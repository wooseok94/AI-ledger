import { Check, CreditCard, Landmark } from 'lucide-react';
import { SubHeader } from '../ui/SubHeader';
import type { AppSettings, MoreSection } from '../../types/ledger';

interface PaymentsSectionProps {
  settings: AppSettings;
  paymentMethods: string[];
  onBack: () => void;
  onNavigateSection: (section: MoreSection) => void;
  onSaveSettings: (next: AppSettings) => void;
}

export function PaymentsSection({
  settings,
  paymentMethods,
  onBack,
  onNavigateSection,
  onSaveSettings,
}: PaymentsSectionProps) {
  const activeDefault = paymentMethods.includes(settings.defaultPaymentMethod)
    ? settings.defaultPaymentMethod
    : paymentMethods[0] ?? '현금';

  return (
    <div className="settings-stack">
      <SubHeader title="결제수단 관리" onBack={onBack} />

      <section className="card">
        <div className="shortcut-pair">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigateSection('assets')}
          >
            <Landmark size={14} />
            <span>자산관리</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigateSection('cards')}
          >
            <CreditCard size={14} />
            <span>카드관리</span>
          </button>
        </div>

        <p className="derived-hint below-shortcuts">
          결제수단은 <strong>현금</strong>과 등록된 <strong>자산(예금·페이 계좌)</strong> 및{' '}
          <strong>카드(신용·체크)</strong>에 따라 자동으로 구성됩니다. 추가·삭제는 위 메뉴에서
          관리해 주세요.
        </p>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>결제수단 ({paymentMethods.length})</h2>
          <span className="hint-text">항목을 눌러 기본 선택</span>
        </div>

        <ul className="manage-list">
          {paymentMethods.map((method) => {
            const isDefault = method === activeDefault;
            return (
              <li key={method}>
                <button
                  type="button"
                  className={`payment-select-item ${isDefault ? 'active' : ''}`}
                  onClick={() => {
                    if (!isDefault) {
                      onSaveSettings({ ...settings, defaultPaymentMethod: method });
                    }
                  }}
                >
                  <strong className="manage-item-name">{method}</strong>
                  {isDefault ? (
                    <span className="badge-pill default-active-pill">
                      <Check size={12} />
                      <span>기본</span>
                    </span>
                  ) : (
                    <span className="hint-text">선택</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
