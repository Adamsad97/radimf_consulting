import { AuthenticationContext } from '@nestjs/authentication';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  type StreamableFile,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  In,
  IsNull,
  type DataSource,
  type EntityManager,
  type SelectQueryBuilder,
} from 'typeorm';
import { BeneficiariesService } from '../beneficiaries/beneficiaries.service.js';
import { CaseFileDocumentsService } from '../case-files/case-file-documents.service.js';
import { CaseFile } from '../case-files/case-file.entity.js';
import type { UploadedDocument } from '../documents/accept-document.decorator.js';
import { DocumentStorageService } from '../documents/document-storage.service.js';
import { NotificationKind } from '../notifications/notification.entity.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import {
  getFullName,
  isStaff,
  UserAccount,
  UserAccountStatus,
} from '../user-accounts/user-account.entity.js';
import type { Pagination } from '../validation/readers.js';
import { Conversation, ConversationMessage } from './conversation.entity.js';
import type { NewConversation, NewMessage } from './conversations.schemas.js';

type MessageContent = Pick<ConversationMessage, 'text'> &
  Partial<
    Pick<
      ConversationMessage,
      | 'attachmentName'
      | 'attachmentMediaType'
      | 'attachmentSizeInBytes'
      | 'attachmentStorageKey'
      | 'caseFileDocumentId'
    >
  >;

const EXCERPT_LENGTH = 200;

/**
 * Messagerie, des deux côtés. Un agent lit les échanges des personnes et des dossiers qu'il suit
 * (ou d'un collègue suspendu qu'il remplace) ; un bénéficiaire, les siens.
 */
@Injectable()
export class ConversationsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly authenticationContext: AuthenticationContext,
    private readonly beneficiariesService: BeneficiariesService,
    private readonly caseFileDocumentsService: CaseFileDocumentsService,
    private readonly documentStorage: DocumentStorageService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** La plus récemment active d'abord. */
  async findPage({ page, pageSize }: Pagination) {
    const [conversations, totalCount] = await this.createAccessibleQuery()
      .orderBy('conversation.lastMessageAt', 'DESC')
      .addOrderBy('conversation.id')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getManyAndCount();
    const conversationIds = conversations.map(({ id }) => id);
    const lastMessages = await this.dataSource
      .getRepository(ConversationMessage)
      .createQueryBuilder('message')
      .distinctOn(['message.conversationId'])
      .where({ conversationId: In(conversationIds) })
      .orderBy('message.conversationId')
      .addOrderBy('message.sentAt', 'DESC')
      .getMany();
    const unreadMessages = await this.dataSource
      .getRepository(ConversationMessage)
      .find({
        select: { id: true, conversationId: true },
        where: { conversationId: In(conversationIds), ...this.unreadByViewer },
      });
    return {
      conversations: conversations.map((conversation) => {
        const lastMessage = lastMessages.find(
          ({ conversationId }) => conversationId === conversation.id,
        );
        return {
          ...this.describe(conversation),
          unreadCount: unreadMessages.filter(
            ({ conversationId }) => conversationId === conversation.id,
          ).length,
          lastMessage: lastMessage && {
            isMine: lastMessage.isFromStaff === this.isViewerStaff,
            excerpt: lastMessage.text.slice(0, EXCERPT_LENGTH),
            attachmentName: lastMessage.attachmentName,
          },
        };
      }),
      totalCount,
    };
  }

  async countUnread(): Promise<{ unreadCount: number }> {
    const result = await this.createAccessibleQuery()
      .innerJoin(
        ConversationMessage,
        'message',
        'message.conversationId = conversation.id AND message.readAt IS NULL AND message.isFromStaff = :fromStaff',
        { fromStaff: !this.isViewerStaff },
      )
      .select('COUNT(*)::int', 'unreadCount')
      .getRawOne<{ unreadCount: number }>();
    return { unreadCount: result?.unreadCount ?? 0 };
  }

  async findOne(id: string) {
    const conversation = await this.findAccessible(id);
    const messages = await this.dataSource
      .getRepository(ConversationMessage)
      .find({
        where: { conversationId: id },
        relations: { author: true, caseFileDocument: true },
        order: { sentAt: 'ASC' },
      });
    return {
      ...this.describe(conversation),
      messages: messages.map((message) => ({
        id: message.id,
        isMine: message.isFromStaff === this.isViewerStaff,
        // Le bénéficiaire écrit à l'agence : le nom de l'agent ne lui est pas donné.
        authorName: this.isViewerStaff ? getFullName(message.author) : null,
        text: message.text,
        sentAt: message.sentAt,
        attachment: message.attachmentName && {
          name: message.attachmentName,
          mediaType: message.attachmentMediaType,
          sizeInBytes: message.attachmentSizeInBytes,
          isDownloadable: message.attachmentStorageKey !== null,
          ...(this.isViewerStaff &&
            message.caseFileDocument && {
              caseFileId: message.caseFileDocument.caseFileId,
              caseFileDocumentId: message.caseFileDocumentId,
            }),
        },
      })),
    };
  }

  async markAsRead(id: string): Promise<void> {
    await this.findAccessible(id);
    await this.dataSource
      .getRepository(ConversationMessage)
      .update(
        { conversationId: id, ...this.unreadByViewer },
        { readAt: new Date() },
      );
  }

  async start({
    beneficiaryId,
    caseFileId,
    subject,
    text,
  }: NewConversation): Promise<{ id: string }> {
    const beneficiary = await this.findParticipant(beneficiaryId);
    if (caseFileId) await this.requireCaseFile(caseFileId, beneficiary.id);
    const conversation = await this.dataSource.transaction(async (manager) => {
      const savedConversation = await manager.save(
        manager.create(Conversation, {
          beneficiaryId: beneficiary.id,
          caseFileId: caseFileId ?? null,
          subject,
          lastMessageAt: new Date(),
        }),
      );
      await this.addMessage(savedConversation.id, { text }, manager);
      return savedConversation;
    });
    conversation.beneficiary = beneficiary;
    await this.informOtherParty(conversation);
    return { id: conversation.id };
  }

  /** Le document d'un bénéficiaire part au dossier ; le fichier d'un agent reste dans la conversation. */
  async send(
    id: string,
    { text, caseFileId }: NewMessage,
    file?: UploadedDocument,
  ): Promise<void> {
    if (!text && !file)
      throw new BadRequestException('A text or a file is required');
    const conversation = await this.findAccessible(id);
    const isFirstUnread = !(await this.dataSource
      .getRepository(ConversationMessage)
      .existsBy({
        conversationId: id,
        isFromStaff: this.isViewerStaff,
        readAt: IsNull(),
      }));
    if (!file)
      await this.dataSource.transaction((manager) =>
        this.addMessage(id, { text }, manager),
      );
    else if (this.isViewerStaff) await this.sendStaffFile(id, text, file);
    else {
      const targetCaseFileId = conversation.caseFileId ?? caseFileId;
      if (!targetCaseFileId)
        throw new ConflictException(
          'Choose the case file this document belongs to',
        );
      await this.caseFileDocumentsService.receiveFromMessage(
        conversation.beneficiary,
        targetCaseFileId,
        file,
        (document, manager) =>
          this.addMessage(
            id,
            {
              text,
              attachmentName: document.name,
              attachmentMediaType: document.mediaType,
              attachmentSizeInBytes: document.sizeInBytes,
              caseFileDocumentId: document.id,
            },
            manager,
          ),
      );
    }
    // Un seul avis tant que la personne n'a pas lu : dix messages de suite ne font pas dix e-mails.
    if (isFirstUnread) await this.informOtherParty(conversation);
  }

  async openAttachment(id: string, messageId: string): Promise<StreamableFile> {
    await this.findAccessible(id);
    const message = await this.dataSource
      .getRepository(ConversationMessage)
      .findOneBy({ id: messageId, conversationId: id });
    if (!message?.attachmentStorageKey) throw new NotFoundException();
    return this.documentStorage.open({
      name: message.attachmentName as string,
      mediaType: message.attachmentMediaType as string,
      storageKey: message.attachmentStorageKey,
    });
  }

  private get viewer(): UserAccount {
    return this.authenticationContext.requireUser() as UserAccount;
  }

  private get isViewerStaff(): boolean {
    return isStaff(this.viewer);
  }

  private get unreadByViewer() {
    return { isFromStaff: !this.isViewerStaff, readAt: IsNull() };
  }

  private createAccessibleQuery(): SelectQueryBuilder<Conversation> {
    const query = this.dataSource
      .getRepository(Conversation)
      .createQueryBuilder('conversation')
      .innerJoinAndSelect('conversation.beneficiary', 'beneficiary')
      .leftJoinAndSelect('conversation.caseFile', 'caseFile')
      .leftJoin('beneficiary.referentAgent', 'referentAgent')
      .leftJoin('caseFile.agent', 'caseFileAgent');
    return query.where(
      this.isViewerStaff
        ? `:viewerId IN (beneficiary.referentAgentId, referentAgent.substituteAccountId, caseFile.agentId, caseFileAgent.substituteAccountId)`
        : 'conversation.beneficiaryId = :viewerId',
      { viewerId: this.viewer.id },
    );
  }

  private async findAccessible(id: string): Promise<Conversation> {
    const conversation = await this.createAccessibleQuery()
      .andWhere('conversation.id = :id', { id })
      .getOne();
    if (!conversation) throw new NotFoundException();
    return conversation;
  }

  /** Le bénéficiaire connecté, ou celui que choisit l'agent : il doit avoir un compte pour lire le message. */
  private async findParticipant(beneficiaryId?: string): Promise<UserAccount> {
    if (!this.isViewerStaff) return this.viewer;
    if (!beneficiaryId)
      throw new BadRequestException('beneficiaryId is required');
    const beneficiary =
      await this.beneficiariesService.findAccessible(beneficiaryId);
    if (beneficiary.status !== UserAccountStatus.Active)
      throw new ConflictException('This person has no online account');
    return beneficiary;
  }

  private async requireCaseFile(
    id: string,
    beneficiaryId: string,
  ): Promise<void> {
    if (
      !(await this.dataSource
        .getRepository(CaseFile)
        .existsBy({ id, beneficiaryId }))
    )
      throw new NotFoundException('Unknown case file');
  }

  private describe({
    id,
    subject,
    lastMessageAt,
    beneficiary,
    caseFile,
  }: Conversation) {
    return {
      id,
      subject,
      lastMessageAt,
      caseFile: caseFile && { id: caseFile.id, reference: caseFile.reference },
      ...(this.isViewerStaff && {
        beneficiary: {
          id: beneficiary.id,
          firstName: beneficiary.firstName,
          lastName: beneficiary.lastName,
        },
      }),
    };
  }

  private async addMessage(
    conversationId: string,
    content: MessageContent,
    manager: EntityManager,
  ): Promise<void> {
    await manager.insert(ConversationMessage, {
      ...content,
      conversationId,
      authorId: this.viewer.id,
      isFromStaff: this.isViewerStaff,
    });
    await manager.update(
      Conversation,
      { id: conversationId },
      { lastMessageAt: new Date() },
    );
  }

  private async sendStaffFile(
    id: string,
    text: string,
    file: UploadedDocument,
  ): Promise<void> {
    const { name, mediaType, sizeInBytes, storageKey } =
      await this.documentStorage.store(file);
    try {
      await this.dataSource.transaction((manager) =>
        this.addMessage(
          id,
          {
            text,
            attachmentName: name,
            attachmentMediaType: mediaType,
            attachmentSizeInBytes: sizeInBytes,
            attachmentStorageKey: storageKey,
          },
          manager,
        ),
      );
    } catch (error) {
      await this.documentStorage.delete([storageKey]);
      throw error;
    }
  }

  /** Le contenu du message ne part jamais par e-mail : il se lit dans l'espace. */
  private async informOtherParty({
    beneficiary,
    caseFileId,
    subject,
  }: Conversation): Promise<void> {
    if (this.isViewerStaff)
      return this.notificationsService.informBeneficiary(beneficiary, {
        kind: NotificationKind.Message,
        text: `Nouveau message de RADIMF : « ${subject} ».`,
        path: '/espace-beneficiaire/messagerie',
        isEmailed: true,
      });
    const caseFile =
      caseFileId &&
      (await this.dataSource
        .getRepository(CaseFile)
        .findOneBy({ id: caseFileId }));
    const agentId = caseFile ? caseFile.agentId : beneficiary.referentAgentId;
    if (agentId)
      await this.notificationsService.informAgent(agentId, {
        kind: NotificationKind.Message,
        text: `Nouveau message de ${getFullName(beneficiary)} : « ${subject} ».`,
        path: '/espace-pro/messagerie',
      });
  }
}
