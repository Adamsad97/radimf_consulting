import {
  Injectable,
  NotFoundException,
  type StreamableFile,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';
import { ActivityType } from '../activity-log/activity-log-entry.entity.js';
import { ActivityLogService } from '../activity-log/activity-log.service.js';
import { getParisToday } from '../date-time/paris-time.js';
import type { UploadedDocument } from '../documents/accept-document.decorator.js';
import { DocumentStorageService } from '../documents/document-storage.service.js';
import type { SortedPagination } from '../validation/readers.js';
import { Testimonial, TestimonialSource } from './testimonial.entity.js';

export type TestimonialDetails = Pick<
  Testimonial,
  'text' | 'signature' | 'context'
>;
export type TestimonialSearch = SortedPagination & { isVisible?: boolean };

const NO_PHOTO = {
  photoName: null,
  photoMediaType: null,
  photoStorageKey: null,
};
const SUBJECT_LENGTH = 60;

const describeForSite = ({
  id,
  text,
  signature,
  context,
  receivedOn,
  photoStorageKey,
}: Testimonial) => ({
  id,
  text,
  signature,
  context,
  receivedOn,
  hasPhoto: photoStorageKey !== null,
});

@Injectable()
export class TestimonialsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly activityLogService: ActivityLogService,
    private readonly documentStorage: DocumentStorageService,
  ) {}

  async findVisible() {
    const testimonials = await this.dataSource.getRepository(Testimonial).find({
      where: { isVisible: true },
      order: { receivedOn: 'DESC', createdAt: 'DESC' },
    });
    return testimonials.map(describeForSite);
  }

  /** `visibleCount` et `hiddenCount` : nombres affichés sur les onglets. */
  async findPage({ isVisible, page, pageSize, order }: TestimonialSearch) {
    const testimonialRepository = this.dataSource.getRepository(Testimonial);
    const testimonials = await testimonialRepository.find({
      where: { ...(isVisible !== undefined && { isVisible }) },
      order: { receivedOn: order, createdAt: order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    return {
      testimonials: testimonials.map((testimonial) => ({
        ...describeForSite(testimonial),
        originalText: testimonial.originalText,
        source: testimonial.source,
        isVisible: testimonial.isVisible,
      })),
      visibleCount: await testimonialRepository.countBy({ isVisible: true }),
      hiddenCount: await testimonialRepository.countBy({ isVisible: false }),
    };
  }

  /** Témoignage reçu à l'agence, masqué jusqu'à la décision de l'administrateur. */
  add(details: TestimonialDetails): Promise<{ id: string }> {
    return this.dataSource.transaction(async (manager) => {
      const { id } = await manager.save(
        manager.create(Testimonial, {
          ...details,
          originalText: details.text,
          receivedOn: getParisToday(),
          source: TestimonialSource.Agency,
        }),
      );
      await this.record(
        "Témoignage reçu à l'agence ajouté",
        details.text,
        manager,
      );
      return { id };
    });
  }

  async correct(id: string, details: TestimonialDetails): Promise<void> {
    await this.change(id, details, 'Témoignage corrigé');
  }

  async changeVisibility(id: string, isVisible: boolean): Promise<void> {
    await this.change(
      id,
      { isVisible },
      isVisible
        ? 'Témoignage rendu visible sur le site'
        : 'Témoignage masqué du site',
    );
  }

  /** Remplace la photo précédente, dont le fichier est supprimé. */
  async setPhoto(id: string, file?: UploadedDocument): Promise<void> {
    const { name, mediaType, storageKey } =
      await this.documentStorage.storePhoto(file);
    try {
      await this.changePhoto(
        id,
        {
          photoName: name,
          photoMediaType: mediaType,
          photoStorageKey: storageKey,
        },
        "Photo d'un témoignage ajoutée",
      );
    } catch (error) {
      await this.documentStorage.delete([storageKey]);
      throw error;
    }
  }

  async removePhoto(id: string): Promise<void> {
    await this.changePhoto(id, NO_PHOTO, "Photo d'un témoignage retirée");
  }

  async remove(id: string): Promise<void> {
    const { photoStorageKey } = await this.dataSource.transaction(
      async (manager) => {
        const testimonial = await this.lock(id, manager);
        await manager.delete(Testimonial, { id });
        await this.record('Témoignage supprimé', testimonial.text, manager);
        return testimonial;
      },
    );
    if (photoStorageKey) await this.documentStorage.delete([photoStorageKey]);
  }

  async openPhoto(
    id: string,
    { mustBeVisible }: { mustBeVisible: boolean },
  ): Promise<StreamableFile> {
    const testimonial = await this.dataSource
      .getRepository(Testimonial)
      .findOneBy({ id, ...(mustBeVisible && { isVisible: true }) });
    if (!testimonial?.photoName || !testimonial.photoMediaType)
      throw new NotFoundException();
    return this.documentStorage.open({
      name: testimonial.photoName,
      mediaType: testimonial.photoMediaType,
      storageKey: testimonial.photoStorageKey,
    });
  }

  private async changePhoto(
    id: string,
    photo: Pick<
      Testimonial,
      'photoName' | 'photoMediaType' | 'photoStorageKey'
    >,
    action: string,
  ): Promise<void> {
    const { photoStorageKey } = await this.change(id, photo, action);
    if (photoStorageKey) await this.documentStorage.delete([photoStorageKey]);
  }

  /** Renvoie le témoignage tel qu'il était avant le changement. */
  private change(
    id: string,
    changes: Partial<Testimonial>,
    action: string,
  ): Promise<Testimonial> {
    return this.dataSource.transaction(async (manager) => {
      const testimonial = await this.lock(id, manager);
      await manager.update(Testimonial, { id }, changes);
      await this.record(action, changes.text ?? testimonial.text, manager);
      return testimonial;
    });
  }

  private async lock(id: string, manager: EntityManager): Promise<Testimonial> {
    const testimonial = await manager.findOne(Testimonial, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!testimonial) throw new NotFoundException();
    return testimonial;
  }

  private record(
    action: string,
    text: string,
    manager: EntityManager,
  ): Promise<void> {
    return this.activityLogService.record(
      {
        type: ActivityType.Settings,
        action,
        subject: text.slice(0, SUBJECT_LENGTH),
      },
      manager,
    );
  }
}
