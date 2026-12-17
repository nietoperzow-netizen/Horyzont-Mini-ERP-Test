import type { ResourceItem } from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { StatusNotice } from '../../../components/ui/StatusNotice';

interface DeleteResourceModalProps {
  resource: ResourceItem | null;
  onClose: () => void;
  onConfirm: (resource: ResourceItem) => Promise<void>;
}

export function DeleteResourceModal({
  resource,
  onClose,
  onConfirm,
}: DeleteResourceModalProps) {
  const { t } = useI18n();

  return (
    <ModalDialog
      open={Boolean(resource)}
      title={t('resource.deleteTitle')}
      subtitle={resource?.id}
      maxWidthClass="max-w-[440px]"
      onClose={onClose}
      footerActions={
        <>
          <button type="button" className="hz-btn" onClick={onClose}>
            {t('app.cancel')}
          </button>
          <button
            type="button"
            className="hz-btn hz-btn-danger"
            onClick={async () => {
              if (resource) {
                await onConfirm(resource);
                onClose();
              }
            }}
          >
            {t('app.confirmDelete')}
          </button>
        </>
      }
    >
      {resource ? (
        <StatusNotice variant="danger">
          {t('resource.deleteWarning', {
            name: resource.name,
            id: resource.id,
          })}
        </StatusNotice>
      ) : null}
    </ModalDialog>
  );
}
