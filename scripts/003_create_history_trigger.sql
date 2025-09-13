-- Function to automatically create history entries when buyers are modified
CREATE OR REPLACE FUNCTION create_buyer_history()
RETURNS TRIGGER AS $$
DECLARE
    history_action TEXT;
    field_name TEXT;
    old_val TEXT;
    new_val TEXT;
BEGIN
    -- Determine the action type
    IF TG_OP = 'INSERT' THEN
        history_action := 'created';
        INSERT INTO public.buyer_history (buyer_id, user_id, action, new_value)
        VALUES (NEW.id, NEW.user_id, history_action, row_to_json(NEW)::TEXT);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        history_action := 'updated';
        
        -- Check if status changed specifically
        IF OLD.status != NEW.status THEN
            INSERT INTO public.buyer_history (buyer_id, user_id, action, field_changed, old_value, new_value)
            VALUES (NEW.id, NEW.user_id, 'status_changed', 'status', OLD.status, NEW.status);
        END IF;
        
        -- Create general update history entry
        INSERT INTO public.buyer_history (buyer_id, user_id, action, old_value, new_value)
        VALUES (NEW.id, NEW.user_id, history_action, row_to_json(OLD)::TEXT, row_to_json(NEW)::TEXT);
        
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        history_action := 'deleted';
        INSERT INTO public.buyer_history (buyer_id, user_id, action, old_value)
        VALUES (OLD.id, OLD.user_id, history_action, row_to_json(OLD)::TEXT);
        RETURN OLD;
    END IF;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic history tracking
CREATE TRIGGER buyer_history_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.buyers
    FOR EACH ROW EXECUTE FUNCTION create_buyer_history();
