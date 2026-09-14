-- =========================================================================
-- MSPK Cloud Storage: Support Tickets Threading Migration
-- Target Database: cloudstorage (PostgreSQL)
-- =========================================================================

-- 1. Ensure feedback_tickets table exists and has ref_id & thread_id columns
CREATE TABLE IF NOT EXISTS feedback_tickets (
    id SERIAL PRIMARY KEY,
    auth_user_id VARCHAR(255) NOT NULL,
    user_email VARCHAR(255),
    user_name VARCHAR(255),
    category VARCHAR(50) NOT NULL DEFAULT 'GENERAL',
    priority VARCHAR(20) DEFAULT 'NORMAL',
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
    attachment_path TEXT,
    attachment_name VARCHAR(255),
    attachment_size BIGINT,
    attachment_mime VARCHAR(100),
    system_info JSONB,
    status VARCHAR(50) DEFAULT 'OPEN',
    ref_id VARCHAR(50),
    thread_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add columns if table already existed without them
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='feedback_tickets' AND column_name='ref_id') THEN
        ALTER TABLE feedback_tickets ADD COLUMN ref_id VARCHAR(50);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='feedback_tickets' AND column_name='thread_id') THEN
        ALTER TABLE feedback_tickets ADD COLUMN thread_id VARCHAR(100);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='feedback_tickets' AND column_name='updated_at') THEN
        ALTER TABLE feedback_tickets ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
    END IF;
END $$;

-- 2. Create feedback_ticket_messages table for threaded replies
CREATE TABLE IF NOT EXISTS feedback_ticket_messages (
    id SERIAL PRIMARY KEY,
    ticket_id INTEGER NOT NULL REFERENCES feedback_tickets(id) ON DELETE CASCADE,
    sender_type VARCHAR(20) NOT NULL, -- 'USER' or 'ADMIN'
    sender_id VARCHAR(255),
    sender_name VARCHAR(255),
    sender_email VARCHAR(255),
    message TEXT NOT NULL,
    attachments JSONB DEFAULT '[]'::jsonb,
    email_ref_id VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_feedback_ticket_messages_ticket_id ON feedback_ticket_messages(ticket_id);
CREATE INDEX IF NOT EXISTS idx_feedback_tickets_status ON feedback_tickets(status);
CREATE INDEX IF NOT EXISTS idx_feedback_tickets_auth_user ON feedback_tickets(auth_user_id);

