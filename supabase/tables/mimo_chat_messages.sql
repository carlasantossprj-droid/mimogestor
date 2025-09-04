CREATE TABLE mimo_chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL,
    message TEXT NOT NULL,
    sender TEXT DEFAULT 'delivery',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);