-- Initialize Rift Marketplace Database
-- This script runs when the PostgreSQL container starts

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create custom types
DO $$ BEGIN
    CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE listing_status AS ENUM ('available', 'sold', 'reserved', 'expired');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded', 'disputed', 'completed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE order_type AS ENUM ('purchase', 'rental', 'auction', 'pre_order');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE shipping_status AS ENUM ('pending', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'failed_delivery', 'returned');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE search_index_type AS ENUM ('listing', 'user', 'conversation', 'message');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE search_index_status AS ENUM ('pending', 'indexed', 'failed', 'outdated');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE search_event_type AS ENUM ('search_query', 'search_result_click', 'search_filter_applied', 'search_suggestion_click', 'search_no_results', 'search_refinement');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE review_type AS ENUM ('listing', 'seller', 'buyer', 'product', 'service');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE review_status AS ENUM ('pending', 'approved', 'rejected', 'hidden', 'flagged');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE review_rating AS ENUM ('1', '2', '3', '4', '5');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE response_type AS ENUM ('seller_response', 'buyer_response', 'admin_response', 'moderator_response');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE analytics_event_type AS ENUM ('user_registration', 'user_login', 'user_logout', 'user_profile_update', 'user_verification', 'listing_created', 'listing_updated', 'listing_deleted', 'listing_viewed', 'listing_liked', 'listing_shared', 'listing_reported', 'order_created', 'order_confirmed', 'order_cancelled', 'order_completed', 'order_refunded', 'payment_initiated', 'payment_success', 'payment_failed', 'payment_refunded', 'search_performed', 'search_result_clicked', 'search_filter_applied', 'review_created', 'review_updated', 'review_deleted', 'review_helpful', 'review_reported', 'message_sent', 'message_received', 'conversation_started', 'admin_action', 'moderation_action', 'system_event');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE analytics_event_category AS ENUM ('user', 'listing', 'order', 'payment', 'search', 'review', 'messaging', 'admin', 'system');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE metric_type AS ENUM ('counter', 'gauge', 'histogram', 'summary');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE metric_category AS ENUM ('user', 'listing', 'order', 'payment', 'search', 'review', 'messaging', 'system', 'business');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE dashboard_type AS ENUM ('overview', 'user_analytics', 'listing_analytics', 'order_analytics', 'payment_analytics', 'search_analytics', 'review_analytics', 'messaging_analytics', 'business_analytics', 'custom');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE dashboard_visibility AS ENUM ('private', 'shared', 'public');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE widget_type AS ENUM ('chart', 'table', 'metric', 'kpi', 'heatmap', 'funnel', 'cohort', 'retention', 'conversion', 'revenue', 'traffic', 'engagement');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create analytics_events table
CREATE TABLE IF NOT EXISTS analytics_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type analytics_event_type NOT NULL,
    category analytics_event_category NOT NULL,
    user_id UUID,
    entity_type VARCHAR(50),
    entity_id UUID,
    session_id VARCHAR(100),
    ip_address VARCHAR(45),
    user_agent TEXT,
    referrer VARCHAR(100),
    device_type VARCHAR(50),
    browser VARCHAR(100),
    os VARCHAR(100),
    country VARCHAR(100),
    city VARCHAR(100),
    state VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    properties JSONB,
    context JSONB,
    event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_analytics_events_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Create analytics_metrics table
CREATE TABLE IF NOT EXISTS analytics_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_name VARCHAR(100) NOT NULL,
    metric_type metric_type NOT NULL,
    category metric_category NOT NULL,
    metric_date DATE NOT NULL,
    time_period VARCHAR(50),
    dimension VARCHAR(100),
    dimension_value VARCHAR(100),
    value DECIMAL(20, 6) NOT NULL DEFAULT 0,
    metadata JSONB,
    breakdown JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create analytics_dashboards table
CREATE TABLE IF NOT EXISTS analytics_dashboards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    dashboard_type dashboard_type NOT NULL,
    visibility dashboard_visibility DEFAULT 'private' NOT NULL,
    user_id UUID,
    layout JSONB NOT NULL,
    filters JSONB,
    settings JSONB,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    is_default BOOLEAN DEFAULT FALSE NOT NULL,
    view_count INTEGER DEFAULT 0 NOT NULL,
    share_count INTEGER DEFAULT 0 NOT NULL,
    last_viewed_at TIMESTAMP WITH TIME ZONE,
    last_updated_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_analytics_dashboards_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile_number);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

-- Order indexes
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_payment_id ON orders(payment_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON orders(created_by);

-- Search indexes
CREATE INDEX IF NOT EXISTS idx_search_indexes_type ON search_indexes(type);
CREATE INDEX IF NOT EXISTS idx_search_indexes_entity_id ON search_indexes(entity_id);
CREATE INDEX IF NOT EXISTS idx_search_indexes_status ON search_indexes(status);
CREATE INDEX IF NOT EXISTS idx_search_indexes_created_by ON search_indexes(created_by);
CREATE INDEX IF NOT EXISTS idx_search_indexes_created_at ON search_indexes(created_at);
CREATE INDEX IF NOT EXISTS idx_search_indexes_searchable_content ON search_indexes USING gin(to_tsvector('english', searchable_content));
CREATE INDEX IF NOT EXISTS idx_search_indexes_metadata ON search_indexes USING gin(metadata);

-- Search analytics indexes
CREATE INDEX IF NOT EXISTS idx_search_analytics_user_id ON search_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_search_analytics_event_type ON search_analytics(event_type);
CREATE INDEX IF NOT EXISTS idx_search_analytics_created_at ON search_analytics(created_at);
CREATE INDEX IF NOT EXISTS idx_search_analytics_event_timestamp ON search_analytics(event_timestamp);

-- Review indexes
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee_id ON reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_reviews_listing_id ON reviews(listing_id);
CREATE INDEX IF NOT EXISTS idx_reviews_order_id ON reviews(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_type ON reviews(type);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_published_at ON reviews(published_at);
CREATE INDEX IF NOT EXISTS idx_reviews_content ON reviews USING gin(to_tsvector('english', content));

-- Review response indexes
CREATE INDEX IF NOT EXISTS idx_review_responses_review_id ON review_responses(review_id);
CREATE INDEX IF NOT EXISTS idx_review_responses_responder_id ON review_responses(responder_id);
CREATE INDEX IF NOT EXISTS idx_review_responses_type ON review_responses(type);
CREATE INDEX IF NOT EXISTS idx_review_responses_created_at ON review_responses(created_at);

-- Review helpful indexes
CREATE INDEX IF NOT EXISTS idx_review_helpful_user_id ON review_helpful(user_id);
CREATE INDEX IF NOT EXISTS idx_review_helpful_review_id ON review_helpful(review_id);
CREATE INDEX IF NOT EXISTS idx_review_helpful_created_at ON review_helpful(created_at);

-- Analytics events indexes
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_category ON analytics_events(category);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_entity_type ON analytics_events(entity_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_entity_id ON analytics_events(entity_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session_id ON analytics_events(session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at ON analytics_events(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_events_event_timestamp ON analytics_events(event_timestamp);
CREATE INDEX IF NOT EXISTS idx_analytics_events_properties ON analytics_events USING gin(properties);
CREATE INDEX IF NOT EXISTS idx_analytics_events_context ON analytics_events USING gin(context);

-- Analytics metrics indexes
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_metric_name ON analytics_metrics(metric_name);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_metric_type ON analytics_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_category ON analytics_metrics(category);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_metric_date ON analytics_metrics(metric_date);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_time_period ON analytics_metrics(time_period);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_dimension ON analytics_metrics(dimension);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_dimension_value ON analytics_metrics(dimension_value);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_created_at ON analytics_metrics(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_metadata ON analytics_metrics USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_analytics_metrics_breakdown ON analytics_metrics USING gin(breakdown);

-- Analytics dashboards indexes
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_user_id ON analytics_dashboards(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_dashboard_type ON analytics_dashboards(dashboard_type);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_visibility ON analytics_dashboards(visibility);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_is_active ON analytics_dashboards(is_active);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_is_default ON analytics_dashboards(is_default);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_created_at ON analytics_dashboards(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_last_viewed_at ON analytics_dashboards(last_viewed_at);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_layout ON analytics_dashboards USING gin(layout);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_filters ON analytics_dashboards USING gin(filters);
CREATE INDEX IF NOT EXISTS idx_analytics_dashboards_settings ON analytics_dashboards USING gin(settings);

-- Admin action types
DO $$ BEGIN
    CREATE TYPE admin_action_type AS ENUM (
        'user_created', 'user_updated', 'user_deleted', 'user_suspended', 'user_activated', 'user_role_changed',
        'listing_approved', 'listing_rejected', 'listing_hidden', 'listing_featured',
        'order_status_updated', 'order_refunded', 'order_dispute_resolved',
        'review_approved', 'review_rejected', 'review_hidden', 'review_flag_resolved',
        'category_created', 'category_updated', 'category_deleted',
        'brand_created', 'brand_updated', 'brand_deleted',
        'config_updated', 'ip_blocked', 'user_agent_blocked', 'content_moderated',
        'dashboard_created', 'dashboard_updated', 'dashboard_deleted',
        'metric_created', 'metric_updated', 'metric_deleted',
        'system_maintenance', 'data_export', 'data_import', 'other'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE admin_action_status AS ENUM ('pending', 'in_progress', 'completed', 'failed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE admin_action_priority AS ENUM ('low', 'normal', 'high', 'urgent', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE config_category AS ENUM ('general', 'security', 'performance', 'integrations', 'notifications', 'payments', 'listings', 'users', 'moderation', 'analytics', 'other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE config_type AS ENUM ('string', 'number', 'boolean', 'json', 'array', 'enum');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE config_status AS ENUM ('active', 'inactive', 'deprecated', 'testing');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE monitor_type AS ENUM ('system', 'database', 'api', 'service', 'external', 'custom');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE monitor_status AS ENUM ('healthy', 'warning', 'critical', 'unknown', 'maintenance');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE alert_level AS ENUM ('info', 'warning', 'error', 'critical', 'emergency');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM (
        'system_alert', 'security_alert', 'user_report', 'content_flag', 'payment_issue',
        'order_dispute', 'maintenance', 'feature_update', 'policy_change', 'compliance_alert',
        'performance_issue', 'backup_status', 'custom'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_priority AS ENUM ('low', 'normal', 'high', 'urgent', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'delivered', 'read', 'failed', 'cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_channel AS ENUM ('email', 'sms', 'push', 'in_app', 'webhook', 'slack', 'discord', 'teams');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create admin_actions table
CREATE TABLE IF NOT EXISTS admin_actions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action_type admin_action_type NOT NULL,
    status admin_action_status DEFAULT 'pending' NOT NULL,
    priority admin_action_priority DEFAULT 'normal' NOT NULL,
    admin_id UUID NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    entity_type VARCHAR(50),
    entity_id UUID,
    metadata JSONB,
    context JSONB,
    scheduled_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_admin_actions_admin_id FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create system_configs table
CREATE TABLE IF NOT EXISTS system_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    category config_category DEFAULT 'general' NOT NULL,
    type config_type DEFAULT 'string' NOT NULL,
    status config_status DEFAULT 'active' NOT NULL,
    value TEXT,
    default_value TEXT,
    validation_rules JSONB,
    metadata JSONB,
    updated_by UUID,
    last_updated_at TIMESTAMP WITH TIME ZONE,
    version INTEGER DEFAULT 1 NOT NULL,
    is_encrypted BOOLEAN DEFAULT FALSE NOT NULL,
    is_readonly BOOLEAN DEFAULT FALSE NOT NULL,
    is_system BOOLEAN DEFAULT FALSE NOT NULL,
    environment VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_system_configs_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Create system_monitors table
CREATE TABLE IF NOT EXISTS system_monitors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    monitor_type monitor_type NOT NULL,
    status monitor_status DEFAULT 'unknown' NOT NULL,
    endpoint VARCHAR(200),
    method VARCHAR(50),
    timeout_ms INTEGER DEFAULT 5000 NOT NULL,
    check_interval_seconds INTEGER DEFAULT 60 NOT NULL,
    retry_count INTEGER DEFAULT 3 NOT NULL,
    headers JSONB,
    body TEXT,
    expected_response JSONB,
    alert_rules JSONB,
    alert_level alert_level DEFAULT 'info' NOT NULL,
    metrics JSONB,
    metadata JSONB,
    last_check TIMESTAMP WITH TIME ZONE,
    last_success TIMESTAMP WITH TIME ZONE,
    last_failure TIMESTAMP WITH TIME ZONE,
    next_check TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    is_paused BOOLEAN DEFAULT FALSE NOT NULL,
    last_error TEXT,
    consecutive_failures INTEGER DEFAULT 0 NOT NULL,
    consecutive_successes INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create admin_notifications table
CREATE TABLE IF NOT EXISTS admin_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type notification_type NOT NULL,
    priority notification_priority DEFAULT 'normal' NOT NULL,
    status notification_status DEFAULT 'pending' NOT NULL,
    channel notification_channel NOT NULL,
    admin_id UUID,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    description TEXT,
    action_url VARCHAR(200),
    action_text VARCHAR(50),
    metadata JSONB,
    delivery_info JSONB,
    context JSONB,
    scheduled_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    read_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    is_read BOOLEAN DEFAULT FALSE NOT NULL,
    is_acknowledged BOOLEAN DEFAULT FALSE NOT NULL,
    is_escalated BOOLEAN DEFAULT FALSE NOT NULL,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_admin_notifications_admin_id FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Admin action indexes
CREATE INDEX IF NOT EXISTS idx_admin_actions_action_type ON admin_actions(action_type);
CREATE INDEX IF NOT EXISTS idx_admin_actions_status ON admin_actions(status);
CREATE INDEX IF NOT EXISTS idx_admin_actions_priority ON admin_actions(priority);
CREATE INDEX IF NOT EXISTS idx_admin_actions_admin_id ON admin_actions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_actions_entity_type ON admin_actions(entity_type);
CREATE INDEX IF NOT EXISTS idx_admin_actions_entity_id ON admin_actions(entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_actions_created_at ON admin_actions(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_actions_scheduled_at ON admin_actions(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_admin_actions_expires_at ON admin_actions(expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_actions_metadata ON admin_actions USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_admin_actions_context ON admin_actions USING gin(context);

-- System config indexes
CREATE INDEX IF NOT EXISTS idx_system_configs_key ON system_configs(key);
CREATE INDEX IF NOT EXISTS idx_system_configs_category ON system_configs(category);
CREATE INDEX IF NOT EXISTS idx_system_configs_type ON system_configs(type);
CREATE INDEX IF NOT EXISTS idx_system_configs_status ON system_configs(status);
CREATE INDEX IF NOT EXISTS idx_system_configs_environment ON system_configs(environment);
CREATE INDEX IF NOT EXISTS idx_system_configs_is_encrypted ON system_configs(is_encrypted);
CREATE INDEX IF NOT EXISTS idx_system_configs_is_readonly ON system_configs(is_readonly);
CREATE INDEX IF NOT EXISTS idx_system_configs_is_system ON system_configs(is_system);
CREATE INDEX IF NOT EXISTS idx_system_configs_created_at ON system_configs(created_at);
CREATE INDEX IF NOT EXISTS idx_system_configs_updated_by ON system_configs(updated_by);
CREATE INDEX IF NOT EXISTS idx_system_configs_validation_rules ON system_configs USING gin(validation_rules);
CREATE INDEX IF NOT EXISTS idx_system_configs_metadata ON system_configs USING gin(metadata);

-- System monitor indexes
CREATE INDEX IF NOT EXISTS idx_system_monitors_monitor_type ON system_monitors(monitor_type);
CREATE INDEX IF NOT EXISTS idx_system_monitors_status ON system_monitors(status);
CREATE INDEX IF NOT EXISTS idx_system_monitors_alert_level ON system_monitors(alert_level);
CREATE INDEX IF NOT EXISTS idx_system_monitors_is_active ON system_monitors(is_active);
CREATE INDEX IF NOT EXISTS idx_system_monitors_is_paused ON system_monitors(is_paused);
CREATE INDEX IF NOT EXISTS idx_system_monitors_last_check ON system_monitors(last_check);
CREATE INDEX IF NOT EXISTS idx_system_monitors_next_check ON system_monitors(next_check);
CREATE INDEX IF NOT EXISTS idx_system_monitors_created_at ON system_monitors(created_at);
CREATE INDEX IF NOT EXISTS idx_system_monitors_headers ON system_monitors USING gin(headers);
CREATE INDEX IF NOT EXISTS idx_system_monitors_expected_response ON system_monitors USING gin(expected_response);
CREATE INDEX IF NOT EXISTS idx_system_monitors_alert_rules ON system_monitors USING gin(alert_rules);
CREATE INDEX IF NOT EXISTS idx_system_monitors_metrics ON system_monitors USING gin(metrics);
CREATE INDEX IF NOT EXISTS idx_system_monitors_metadata ON system_monitors USING gin(metadata);

-- Admin notification indexes
CREATE INDEX IF NOT EXISTS idx_admin_notifications_type ON admin_notifications(type);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_priority ON admin_notifications(priority);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_status ON admin_notifications(status);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_channel ON admin_notifications(channel);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_admin_id ON admin_notifications(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_is_read ON admin_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_is_acknowledged ON admin_notifications(is_acknowledged);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_is_escalated ON admin_notifications(is_escalated);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON admin_notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_scheduled_at ON admin_notifications(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_expires_at ON admin_notifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_metadata ON admin_notifications USING gin(metadata);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_delivery_info ON admin_notifications USING gin(delivery_info);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_context ON admin_notifications USING gin(context);

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE 'Rift Marketplace database initialized successfully!';
END $$;
