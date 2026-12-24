import { CurrentUser, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AllowRoles } from '../authentication/allow-roles.decorator.js';
import {
  UserRole,
  type UserAccount,
} from '../user-accounts/user-account.entity.js';
import {
  createInputSchema,
  InvalidInputError,
} from '../validation/create-input-schema.js';
import {
  readChoice,
  readDayRange,
  readOptionalText,
  readSortedPagination,
  readTrimmedText,
  type InputFields,
  type SortedPagination,
} from '../validation/readers.js';
import {
  AnnouncementAudience,
  AnnouncementLevel,
} from './announcement.entity.js';
import {
  AnnouncementsService,
  type AnnouncementDetails,
} from './announcements.service.js';

/** Une adresse complète, ou « //autre-site », ferait sortir du site. */
const SITE_PATH_PATTERN = /^\/(?![/\\])\S*$/;

function readLink(
  fields: InputFields,
): Pick<AnnouncementDetails, 'linkPath' | 'linkLabel'> {
  if (!readOptionalText(fields, 'linkPath'))
    return { linkPath: null, linkLabel: null };
  const linkPath = readTrimmedText(fields, 'linkPath');
  if (!SITE_PATH_PATTERN.test(linkPath))
    throw new InvalidInputError(
      'linkPath must be a path of the site, like "/ateliers"',
    );
  return { linkPath, linkLabel: readTrimmedText(fields, 'linkLabel', 40) };
}

const announcementPageSchema =
  createInputSchema<SortedPagination>(readSortedPagination);
const announcementSchema = createInputSchema<AnnouncementDetails>((fields) => ({
  text: readTrimmedText(fields, 'text'),
  level: readChoice(fields, 'level', Object.values(AnnouncementLevel)),
  audience: readChoice(fields, 'audience', Object.values(AnnouncementAudience)),
  ...readDayRange(fields),
  ...readLink(fields),
}));

@Controller()
@AllowRoles(UserRole.Administrator)
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  /** Dans un espace : celles de tout le monde et celles de son public. */
  @AllowRoles(UserRole.Beneficiary, UserRole.Agent, UserRole.Administrator)
  @Get('my-announcements')
  findOwn(@CurrentUser() { role }: UserAccount) {
    return this.announcementsService.findCurrent(role);
  }

  @Get('announcements')
  findPage(@Query({ schema: announcementPageSchema }) page: SortedPagination) {
    return this.announcementsService.findPage(page);
  }

  @Post('announcements')
  add(@Body({ schema: announcementSchema }) details: AnnouncementDetails) {
    return this.announcementsService.add(details);
  }

  @Put('announcements/:announcementId')
  @HttpCode(204)
  async update(
    @Param('announcementId', ParseUUIDPipe) id: string,
    @Body({ schema: announcementSchema }) details: AnnouncementDetails,
  ): Promise<void> {
    await this.announcementsService.update(id, details);
  }

  @Delete('announcements/:announcementId')
  @HttpCode(204)
  async remove(
    @Param('announcementId', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.announcementsService.remove(id);
  }
}

/** Site public : seulement les annonces pour tout le monde. */
@Public()
@Controller('public-announcements')
export class PublicAnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Get()
  findCurrent() {
    return this.announcementsService.findCurrent();
  }
}
