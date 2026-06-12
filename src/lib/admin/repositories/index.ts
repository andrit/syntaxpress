export { BaseRepository, RepositoryError, unwrap } from './base';
export type { DbClient, PaginationParams, PaginatedResult } from './base';

export { AdminUserRepository } from './admin-user.repository';
export type { AdminUser, AdminRole } from './admin-user.repository';

export { DesignRepository } from './design.repository';
export type { Design, DesignStatus, WizardStep, AssetStatus, DesignFilters } from './design.repository';

export { RunRepository } from './run.repository';
export type { Run, RunStatus } from './run.repository';

export { RunDesignRepository } from './run-design.repository';
export type { RunDesign } from './run-design.repository';

export { PlatformCopyRepository } from './platform-copy.repository';
export type { PlatformCopy, Platform } from './platform-copy.repository';

export { PlatformExportRepository } from './platform-export.repository';
export type { PlatformExport, ExportType } from './platform-export.repository';

export { CopyTemplateRepository } from './copy-template.repository';
export type { CopyTemplate } from './copy-template.repository';

export { PrintfulVariantMapRepository } from './printful-variant-map.repository';
export type { PrintfulVariantMap } from './printful-variant-map.repository';

// ──────────────────────────────────────────────
// Repository Factory
// ──────────────────────────────────────────────

import type { DbClient } from './base';
import { AdminUserRepository } from './admin-user.repository';
import { DesignRepository } from './design.repository';
import { RunRepository } from './run.repository';
import { RunDesignRepository } from './run-design.repository';
import { PlatformCopyRepository } from './platform-copy.repository';
import { PlatformExportRepository } from './platform-export.repository';
import { CopyTemplateRepository } from './copy-template.repository';
import { PrintfulVariantMapRepository } from './printful-variant-map.repository';

export function createRepositories(db: DbClient) {
  return {
    adminUsers:          new AdminUserRepository(db),
    designs:             new DesignRepository(db),
    runs:                new RunRepository(db),
    runDesigns:          new RunDesignRepository(db),
    platformCopies:      new PlatformCopyRepository(db),
    platformExports:     new PlatformExportRepository(db),
    copyTemplates:       new CopyTemplateRepository(db),
    printfulVariantMaps: new PrintfulVariantMapRepository(db),
  } as const;
}

export type Repositories = ReturnType<typeof createRepositories>;
