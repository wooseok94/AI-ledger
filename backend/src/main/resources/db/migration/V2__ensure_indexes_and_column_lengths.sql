-- Idempotent schema upgrade for both fresh installs and pre-Flyway live EC2 PostgreSQL databases

ALTER TABLE ledger_entries ALTER COLUMN payment_method TYPE VARCHAR(100);
ALTER TABLE ledger_entries ADD COLUMN IF NOT EXISTS card_id BIGINT;

CREATE INDEX IF NOT EXISTS idx_ledger_entries_book_date
    ON ledger_entries (book_id, transaction_date);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_book_asset
    ON ledger_entries (book_id, asset_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_book_payment
    ON ledger_entries (book_id, payment_method);

CREATE INDEX IF NOT EXISTS idx_assets_book_id
    ON assets (book_id);
CREATE INDEX IF NOT EXISTS idx_asset_balance_histories_asset_created
    ON asset_balance_histories (asset_id, created_at);

CREATE INDEX IF NOT EXISTS idx_cards_book_id
    ON cards (book_id);
CREATE INDEX IF NOT EXISTS idx_cards_linked_asset_id
    ON cards (linked_asset_id);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id
    ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at
    ON refresh_tokens (expires_at);

CREATE INDEX IF NOT EXISTS idx_ledger_book_members_user_joined
    ON ledger_book_members (user_id, joined_at);
