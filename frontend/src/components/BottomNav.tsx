import { BarChart3, MoreHorizontal, Plus } from 'lucide-react';
import type { ActiveTab } from '../types/ledger';

interface BottomNavProps {
  activeTab: ActiveTab;
  sheetOpen: boolean;
  hasDraft: boolean;
  onSelectTab: (tab: ActiveTab) => void;
  onToggleSheet: () => void;
}

export function BottomNav({
  activeTab,
  sheetOpen,
  hasDraft,
  onSelectTab,
  onToggleSheet,
}: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="하단 메뉴">
      <div className="bottom-nav-inner">
        <button
          type="button"
          className={`nav-tab ${activeTab === 'stats' && !sheetOpen ? 'active' : ''}`}
          onClick={() => onSelectTab('stats')}
        >
          <BarChart3 size={21} strokeWidth={activeTab === 'stats' ? 2.4 : 2} />
          <span>통계</span>
        </button>

        <div className="nav-fab-slot">
          <button
            type="button"
            className={`nav-fab ${sheetOpen ? 'open' : ''}`}
            onClick={onToggleSheet}
            aria-label={sheetOpen ? '입력창 내리기' : '가계부 입력 열기'}
            aria-expanded={sheetOpen}
          >
            <Plus size={26} strokeWidth={2.6} />
            {hasDraft && !sheetOpen && (
              <span className="fab-draft-dot" title="작성 중인 입력 내용이 있습니다" />
            )}
          </button>
        </div>

        <button
          type="button"
          className={`nav-tab ${activeTab === 'more' && !sheetOpen ? 'active' : ''}`}
          onClick={() => onSelectTab('more')}
        >
          <MoreHorizontal size={21} strokeWidth={activeTab === 'more' ? 2.4 : 2} />
          <span>더보기</span>
        </button>
      </div>
    </nav>
  );
}
