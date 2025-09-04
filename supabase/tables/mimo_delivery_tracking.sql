CREATE TABLE mimo_delivery_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL,
    delivery_person_name TEXT,
    delivery_person_photo TEXT,
    delivery_vehicle TEXT,
    delivery_vehicle_color TEXT,
    delivery_status TEXT DEFAULT 'searching',
    current_lat DECIMAL(10,8),
    current_lng DECIMAL(10,8),
    estimated_arrival TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);