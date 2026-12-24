-- AI-ledger v0.20.0 PostgreSQL Baseline Schema (managed by Flyway)

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(120) NOT NULL,
    name VARCHAR(40) NOT NULL,
    role VARCHAR(16),
    status VARCHAR(16),
    pending_invite_code VARCHAR(16),
    active_book_id BIGINT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGSERIAL PRIMARY KEY,
    token VARCHAR(128) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS ledger_books (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL,
    invite_code VARCHAR(16) NOT NULL UNIQUE,
    owner_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS ledger_book_members (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role VARCHAR(16) NOT NULL,
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_ledger_book_members_book_user UNIQUE (book_id, user_id)
);

CREATE TABLE IF NOT EXISTS assets (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    type VARCHAR(20) NOT NULL,
    name VARCHAR(80) NOT NULL,
    balance BIGINT NOT NULL,
    included_in_total BOOLEAN NOT NULL,
    memo VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS asset_balance_histories (
    id BIGSERIAL PRIMARY KEY,
    asset_id BIGINT NOT NULL,
    previous_balance BIGINT NOT NULL,
    new_balance BIGINT NOT NULL,
    diff_amount BIGINT NOT NULL,
    reason VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    type VARCHAR(16) NOT NULL,
    name VARCHAR(80) NOT NULL,
    linked_asset_id BIGINT,
    payment_day INTEGER,
    billing_start_month_offset INTEGER,
    billing_start_day INTEGER,
    billing_end_month_offset INTEGER,
    billing_end_day INTEGER,
    memo VARCHAR(200),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS credit_card_payments (
    id BIGSERIAL PRIMARY KEY,
    card_id BIGINT NOT NULL,
    billing_month VARCHAR(7) NOT NULL,
    billed_amount BIGINT NOT NULL,
    paid_amount BIGINT NOT NULL,
    linked_asset_id BIGINT,
    payment_date DATE NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_credit_card_payments_card_month UNIQUE (card_id, billing_month)
);

CREATE TABLE IF NOT EXISTS ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    created_by_user_id BIGINT,
    created_by_name VARCHAR(40),
    transaction_date DATE NOT NULL,
    type VARCHAR(16) NOT NULL,
    category VARCHAR(50) NOT NULL,
    item VARCHAR(120) NOT NULL,
    amount BIGINT NOT NULL,
    payment_method VARCHAR(100) NOT NULL,
    asset_id BIGINT,
    card_id BIGINT,
    memo VARCHAR(300),
    raw_input VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE IF NOT EXISTS budgets (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    period VARCHAR(16) NOT NULL,
    period_key VARCHAR(16) NOT NULL,
    amount BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_budgets_book_period_key UNIQUE (book_id, period, period_key)
);

CREATE TABLE IF NOT EXISTS category_budgets (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    period VARCHAR(16) NOT NULL,
    period_key VARCHAR(16) NOT NULL,
    category VARCHAR(50) NOT NULL,
    amount BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_category_budgets_book_period_key_cat UNIQUE (book_id, period, period_key, category)
);

CREATE TABLE IF NOT EXISTS budget_rollover_logs (
    id BIGSERIAL PRIMARY KEY,
    book_id BIGINT NOT NULL,
    target_month VARCHAR(7) NOT NULL,
    source_month VARCHAR(7) NOT NULL,
    executed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_budget_rollover_logs_book_month UNIQUE (book_id, target_month)
);
