import { ChevronLeft } from 'lucide-react';

interface SubHeaderProps {
  title: string;
  backLabel?: string;
  onBack: () => void;
}

export function SubHeader({ title, backLabel = '더보기', onBack }: SubHeaderProps) {
  return (
    <div className="sub-header">
      <button type="button" className="back-btn" onClick={onBack}>
        <ChevronLeft size={18} />
        <span>{backLabel}</span>
      </button>
      <h2>{title}</h2>
      <div className="sub-header-spacer" />
    </div>
  );
}
