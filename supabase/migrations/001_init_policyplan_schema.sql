CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    email TEXT,
    age INTEGER NOT NULL CHECK (age >= 18 AND age <= 75),
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'male', 'female')),
    smoker BOOLEAN NOT NULL DEFAULT FALSE,
    annual_income NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (annual_income >= 0),
    monthly_expenses NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (monthly_expenses >= 0),
    dependants_count INTEGER NOT NULL DEFAULT 0 CHECK (dependants_count >= 0),
    existing_life_cover NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (existing_life_cover >= 0),
    outstanding_loans NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (outstanding_loans >= 0),
    usable_savings NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (usable_savings >= 0),
    desired_tenure INTEGER NOT NULL DEFAULT 20 CHECK (desired_tenure >= 1),
    affordable_monthly_premium NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (affordable_monthly_premium >= 0),
    payment_frequency TEXT NOT NULL DEFAULT 'Annual'
        CHECK (payment_frequency IN ('Annual', 'Half-Yearly', 'Quarterly', 'Monthly')),
    save_consent BOOLEAN NOT NULL DEFAULT TRUE CHECK (save_consent = TRUE),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_profile_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    goal_name TEXT NOT NULL,
    target_amount NUMERIC(15, 2) NOT NULL CHECK (target_amount >= 0),
    target_years INTEGER NOT NULL CHECK (target_years >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.products (
    product_id TEXT PRIMARY KEY,
    product_name TEXT NOT NULL,
    product_type TEXT NOT NULL,
    variant TEXT,
    participation TEXT,
    plain_language_summary TEXT,
    min_entry_age INTEGER,
    max_entry_age INTEGER,
    max_maturity_age INTEGER,
    min_sum_assured_inr NUMERIC(15, 2),
    max_sum_assured_inr NUMERIC(15, 2),
    sum_assured_step_inr NUMERIC(15, 2),
    policy_term_rule TEXT,
    allowed_policy_terms TEXT,
    min_policy_term_years INTEGER,
    max_policy_term_years INTEGER,
    premium_payment_options TEXT,
    premium_payment_rules TEXT,
    premium_modes TEXT,
    modal_factor_annual NUMERIC(8, 4),
    modal_factor_half_yearly NUMERIC(8, 4),
    modal_factor_quarterly NUMERIC(8, 4),
    modal_factor_monthly NUMERIC(8, 4),
    sa_band_factors JSONB,
    min_annual_premium_inr NUMERIC(15, 2),
    max_annual_premium_inr NUMERIC(15, 2),
    sa_multiple_of_annual_premium NUMERIC(10, 2),
    min_annual_income_inr NUMERIC(15, 2),
    income_multiple_limits JSONB,
    max_new_non_term_sa_multiple_of_income NUMERIC(10, 2),
    non_earning_applicant_rule TEXT,
    non_earning_applicant_allowed BOOLEAN,
    non_earning_max_cover_inr NUMERIC(15, 2),
    non_earning_max_multiple_of_spouse_income NUMERIC(10, 2),
    riders_allowed TEXT,
    ulip_fund_ids TEXT,
    death_benefit TEXT,
    maturity_benefit TEXT,
    survival_benefits TEXT,
    key_features TEXT,
    key_exclusions TEXT,
    surrender_and_lock_in TEXT,
    lock_in_years INTEGER,
    medical_underwriting TEXT,
    nri_eligible BOOLEAN,
    illustrative_bonus_4pct_scenario_per_1000_sa_pa NUMERIC(10, 4),
    illustrative_bonus_8pct_scenario_per_1000_sa_pa NUMERIC(10, 4),
    ulip_charges JSONB,
    extra_rules JSONB,
    pricing_source TEXT
);

CREATE TABLE IF NOT EXISTS public.advisors (
    advisor_id TEXT PRIMARY KEY,
    advisor_name TEXT NOT NULL,
    languages TEXT[] NOT NULL DEFAULT '{}',
    specialisations TEXT[] NOT NULL DEFAULT '{}',
    consultation_modes TEXT[] NOT NULL DEFAULT '{}',
    years_experience INTEGER NOT NULL DEFAULT 0,
    rating NUMERIC(3, 2) NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    working_days TEXT,
    shift_start TEXT,
    shift_end TEXT,
    lunch_break TEXT,
    email TEXT
);

CREATE TABLE IF NOT EXISTS public.advisor_slots (
    slot_id TEXT PRIMARY KEY,
    advisor_id TEXT NOT NULL REFERENCES public.advisors(advisor_id) ON DELETE CASCADE,
    slot_start TIMESTAMPTZ NOT NULL,
    slot_end TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'booked')),
    locked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_advisor_slots_advisor_status
    ON public.advisor_slots(advisor_id, status, slot_start);

CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    advisor_id TEXT NOT NULL REFERENCES public.advisors(advisor_id),
    slot_id TEXT UNIQUE NOT NULL REFERENCES public.advisor_slots(slot_id),
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    consultation_mode TEXT,
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.consultation_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_reference TEXT UNIQUE NOT NULL REFERENCES public.bookings(booking_reference) ON DELETE CASCADE,
    advisor_id TEXT NOT NULL REFERENCES public.advisors(advisor_id),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    verified_consultation BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.claims_document_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    storage_bucket TEXT NOT NULL DEFAULT 'policy-documents-private',
    storage_path TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    policy_number_entered TEXT,
    report_summary JSONB,
    user_saved_consent BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.book_advisor_slot(
    p_advisor_id TEXT,
    p_slot_id TEXT,
    p_customer_name TEXT,
    p_customer_email TEXT,
    p_user_id UUID DEFAULT NULL,
    p_consultation_mode TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_slot RECORD;
    v_advisor RECORD;
    v_ref TEXT;
    v_booking_id UUID;
BEGIN
    SELECT * INTO v_slot
    FROM public.advisor_slots
    WHERE slot_id = p_slot_id AND advisor_id = p_advisor_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'SLOT_NOT_FOUND: Invalid advisor_id or slot_id';
    END IF;

    IF v_slot.status <> 'available' THEN
        RAISE EXCEPTION 'SLOT_ALREADY_BOOKED: This consultation slot is no longer available';
    END IF;

    SELECT * INTO v_advisor
    FROM public.advisors
    WHERE advisor_id = p_advisor_id;

    v_ref := 'PP-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 8));

    UPDATE public.advisor_slots
    SET status = 'booked', locked_at = NOW()
    WHERE slot_id = p_slot_id;

    INSERT INTO public.bookings (
        booking_reference, user_id, advisor_id, slot_id,
        customer_name, customer_email, consultation_mode, status
    )
    VALUES (
        v_ref, p_user_id, p_advisor_id, p_slot_id,
        p_customer_name, p_customer_email,
        COALESCE(p_consultation_mode, v_advisor.consultation_modes[1]),
        'confirmed'
    )
    RETURNING id INTO v_booking_id;

    RETURN jsonb_build_object(
        'bookingId', v_booking_id,
        'bookingReference', v_ref,
        'advisorId', v_advisor.advisor_id,
        'advisorName', v_advisor.advisor_name,
        'slotId', v_slot.slot_id,
        'slotStart', v_slot.slot_start,
        'slotEnd', v_slot.slot_end,
        'slotLabel', TO_CHAR(v_slot.slot_start AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') || ' - ' || TO_CHAR(v_slot.slot_end AT TIME ZONE 'UTC', 'HH24:MI'),
        'nextSteps', 'Join the session 5 minutes early via the consultation link sent to ' || p_customer_email || '. Keep your PolicyPlan coverage summary handy.'
    );
END;
$$;

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profile_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisor_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims_document_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read products" ON public.products FOR SELECT USING (TRUE);
CREATE POLICY "Public read advisors" ON public.advisors FOR SELECT USING (TRUE);
CREATE POLICY "Public read advisor_slots" ON public.advisor_slots FOR SELECT USING (TRUE);
CREATE POLICY "Public read verified feedback" ON public.consultation_feedback FOR SELECT USING (TRUE);

CREATE POLICY "Users read own profile" ON public.user_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own profile" ON public.user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id AND save_consent = TRUE);
CREATE POLICY "Users update own profile" ON public.user_profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own profile" ON public.user_profiles FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users manage own goals" ON public.user_profile_goals
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles up
            WHERE up.id = user_profile_goals.profile_id AND up.user_id = auth.uid()
        )
    );

CREATE POLICY "Users read own bookings" ON public.bookings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users manage own claims records" ON public.claims_document_records FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
