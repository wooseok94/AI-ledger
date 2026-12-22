import { BarChart3, Landmark, MoreHorizontal, Plus, Wallet } from 'lucide-react';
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
          <BarChart3 size={20} strokeWidth={activeTab === 'stats' ? 2.4 : 2} />
          <span>통계</span>
        </button>

        <button
          type="button"
          className={`nav-tab ${activeTab === 'assets' && !sheetOpen ? 'active' : ''}`}
          onClick={() => onSelectTab('assets')}
        >
          <Landmark size={20} strokeWidth={activeTab === 'assets' ? 2.4 : 2} />
          <span>자산</span>
        </button>

        <div className="nav-fab-slot">
          <button
            type="button"
            className={`nav-fab ${sheetOpen ? 'open' : ''}`}
            onClick={onToggleSheet}
            aria-label={sheetOpen ? '입력창 내리기' : '가계부 입력 열기'}
            aria-expanded={sheetOpen}
          >
            <Plus size={25} strokeWidth={2.6} />
            {hasDraft && !sheetOpen && (
              <span className="fab-draft-dot" title="작성 중인 입력 내용이 있습니다" />
            )}
          </button>
        </div>

        <button
          type="button"
          className={`nav-tab ${activeTab === 'budget' && !sheetOpen ? 'active' : ''}`}
          onClick={() => onSelectTab('budget')}
        >
          <Wallet size={20} strokeWidth={activeTab === 'budget' ? 2.4 : 2} />
          <span>예산</span>
        </button>

        <button
          type="button"
          className={`nav-tab ${activeTab === 'more' && !sheetOpen ? 'active' : ''}`}
          onClick={() => onSelectTab('more')}
        >
          <MoreHorizontal size={20} strokeWidth={activeTab === 'more' ? 2.4 : 2} />
          <span>더보기</span>
        </button>
      </div>
    </nav>
  );
}
