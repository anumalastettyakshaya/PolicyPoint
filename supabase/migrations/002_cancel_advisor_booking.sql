CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_one_active_per_customer
    ON public.bookings (LOWER(customer_email))
    WHERE status = 'confirmed';

CREATE OR REPLACE FUNCTION public.cancel_advisor_booking(
    p_booking_reference TEXT,
    p_customer_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_booking RECORD;
BEGIN
    SELECT * INTO v_booking
    FROM public.bookings
    WHERE booking_reference = p_booking_reference
      AND LOWER(customer_email) = LOWER(TRIM(p_customer_email))
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'BOOKING_NOT_FOUND: No matching booking';
    END IF;

    IF v_booking.status <> 'confirmed' THEN
        RAISE EXCEPTION 'BOOKING_NOT_ACTIVE: Booking is not confirmed';
    END IF;

    UPDATE public.advisor_slots
    SET status = 'available', locked_at = NULL
    WHERE slot_id = v_booking.slot_id
      AND advisor_id = v_booking.advisor_id;

    UPDATE public.bookings
    SET status = 'cancelled'
    WHERE id = v_booking.id;

    RETURN jsonb_build_object(
        'bookingReference', v_booking.booking_reference,
        'slotId', v_booking.slot_id,
        'status', 'cancelled'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_advisor_booking(TEXT, TEXT) TO anon, authenticated;
