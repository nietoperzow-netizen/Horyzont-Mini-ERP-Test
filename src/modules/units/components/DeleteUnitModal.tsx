import type { OrgUnitNode } from '../../../contracts/erp';
import { useI18n } from '../../../lib/i18n';
import { ModalDialog } from '../../../components/ui/ModalDialog';
import { StatusNotice } from '../../../components/ui/StatusNotice';

interface DeleteUnitModalProps {
  unit: OrgUnitNode | null;
  descendantCount: number;
  onClose: () => void;
  onConfirm: (unit: OrgUnitNode) => Promise<void>;
}

export function DeleteUnitModal({
  unit,
  descendantCount,
  onClose,
  onConfirm,
}: DeleteUnitModalProps) {
  const { t } = useI18n();

  return (
    <ModalDialog
      open={Boolean(unit)}
      title={t('units.deleteTitle')}
      subtitle={unit?.id}
      maxWidthClass="max-w-[460px]"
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
              if (unit) {
                await onConfirm(unit);
                onClose();
              }
            }}
          >
            {t('app.confirmDelete')}
          </button>
        </>
      }
    >
      {unit ? (
        <StatusNotice variant="danger">
          {t('units.deleteWarning', {
            name: unit.name,
            id: unit.id,
            descendants: descendantCount,
          })}
        </StatusNotice>
      ) : null}
    </ModalDialog>
  );
}
