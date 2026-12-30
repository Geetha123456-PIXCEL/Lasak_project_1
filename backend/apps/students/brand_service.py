from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.students.models import PracticeBrand
from apps.submissions.models import StudentSubmission

SAMPLE_BUSINESSES = [
    {
        "key": "brewbox_cafe",
        "brand_name": "BrewBox Filter Cafe",
        "brand_source": PracticeBrand.BrandSource.PLATFORM_SAMPLE,
        "business_type": "Local B2C Cafe",
        "industry": "Food & Beverage",
        "product_or_service": "Artisanal filter coffee, cold brews, and quiet co-working snacks",
        "business_description": "Neighborhood specialty coffee shop with study hours and takeaway subscriptions.",
        "target_location": "Indiranagar, Bengaluru (5 km radius)",
        "target_audience": "Students, remote developers, and young professionals aged 20-35",
        "main_business_objective": "Generate 150 monthly repeat cafe orders and 60 study-pass signups in 90 days",
        "website_url": "https://brewbox-sample.example.com",
        "social_media_urls": {"instagram": "https://instagram.com/brewboxsample"},
        "positioning_statement": "Your quiet neighborhood filter coffee corner built for focused work.",
        "channels_json": ["Google Business Profile", "Instagram", "WhatsApp"],
    },
    {
        "key": "fitpulse_studio",
        "brand_name": "FitPulse 45 Gym",
        "brand_source": PracticeBrand.BrandSource.PLATFORM_SAMPLE,
        "business_type": "Local Service / Fitness",
        "industry": "Health & Wellness",
        "product_or_service": "45-minute evening strength & conditioning batches",
        "business_description": "Time-efficient group fitness studio designed for busy office workers.",
        "target_location": "Pune Metro (8 km radius)",
        "target_audience": "Working professionals aged 25-40 seeking structured evening workouts",
        "main_business_objective": "Book 80 free trial sessions per month at under INR 250 per lead",
        "website_url": "",
        "social_media_urls": {"instagram": "https://instagram.com/fitpulsesample"},
        "positioning_statement": "High-impact 45-minute evening workouts for people with 9-hour workdays.",
        "channels_json": ["Instagram", "Meta Ads", "Google Search Ads"],
    },
    {
        "key": "greenbasket_organic",
        "brand_name": "GreenBasket Organics",
        "brand_source": PracticeBrand.BrandSource.PLATFORM_SAMPLE,
        "business_type": "D2C & Local Grocery",
        "industry": "Organic Groceries",
        "product_or_service": "Farm-fresh organic vegetable baskets and weekly subscriptions",
        "business_description": "Direct-from-farm organic produce delivered within 24 hours of harvest.",
        "target_location": "Hyderabad",
        "target_audience": "Health-conscious young families and fitness enthusiasts aged 28-45",
        "main_business_objective": "Achieve 150 new online basket orders in 3 months",
        "website_url": "https://greenbasket-sample.example.com",
        "social_media_urls": {},
        "positioning_statement": "Pesticide-free farm produce delivered to your kitchen within 24 hours.",
        "channels_json": ["Google Search Ads", "Instagram", "WhatsApp"],
    },
]


class PracticeBrandService:
    @staticmethod
    def get_samples() -> list[dict]:
        return SAMPLE_BUSINESSES

    @staticmethod
    def serialize_brand(brand: PracticeBrand | None) -> dict | None:
        if brand is None:
            return None
        return {
            "id": str(brand.id),
            "brand_name": brand.brand_name,
            "brand_source": brand.brand_source,
            "business_type": brand.business_type,
            "industry": brand.industry or brand.category,
            "product_or_service": brand.product_or_service,
            "business_description": brand.business_description,
            "target_location": brand.target_location or brand.location,
            "price_range": brand.price_range,
            "target_audience": brand.target_audience,
            "main_business_objective": brand.main_business_objective or brand.smart_objective,
            "website_url": brand.website_url,
            "social_media_urls": brand.social_media_urls,
            "persona_json": brand.persona_json,
            "positioning_statement": brand.positioning_statement,
            "kpis_json": brand.kpis_json,
            "channels_json": brand.channels_json,
            "competitors_json": brand.competitors_json,
            "brand_assets_json": brand.brand_assets_json,
            "updated_at": brand.updated_at,
        }

    @staticmethod
    def get_brand(student) -> dict | None:
        brand = PracticeBrand.objects.filter(student=student).first()
        return PracticeBrandService.serialize_brand(brand)

    @staticmethod
    @transaction.atomic
    def upsert_brand(student, data: dict) -> dict:
        brand_name = str(data.get("brand_name", "")).strip()
        if not brand_name:
            raise ValidationError({"brand_name": ["Brand name is required."]})

        brand, _ = PracticeBrand.objects.get_or_create(
            student=student,
            defaults={"brand_name": brand_name},
        )
        updatable_fields = [
            "brand_name",
            "brand_source",
            "business_type",
            "industry",
            "product_or_service",
            "business_description",
            "target_location",
            "price_range",
            "target_audience",
            "main_business_objective",
            "website_url",
            "social_media_urls",
            "persona_json",
            "positioning_statement",
            "kpis_json",
            "channels_json",
            "competitors_json",
            "brand_assets_json",
        ]
        for field in updatable_fields:
            if field in data:
                setattr(brand, field, data[field])

        # Sync legacy aliases cleanly
        if "industry" in data:
            brand.category = data["industry"]
        if "target_location" in data:
            brand.location = data["target_location"]
        if "main_business_objective" in data:
            brand.smart_objective = data["main_business_objective"]

        brand.save()
        return PracticeBrandService.serialize_brand(brand)

    @staticmethod
    def get_reuse_context(student, module_number: int) -> dict:
        brand = PracticeBrand.objects.filter(student=student).first()
        brand_data = PracticeBrandService.serialize_brand(brand)

        prior_deliverables = []
        if brand_data:
            subs = (
                StudentSubmission.objects.filter(
                    module_progress__enrollment__student=student,
                    module_progress__module__number__lt=module_number,
                    status__in=[StudentSubmission.Status.SUBMITTED, StudentSubmission.Status.APPROVED],
                )
                .select_related("module_progress__module")
                .order_by("module_progress__module__number", "-version")
            )
            seen_mods = set()
            for s in subs:
                m_num = s.module_progress.module.number
                if m_num not in seen_mods:
                    seen_mods.add(m_num)
                    prior_deliverables.append(
                        {
                            "module_number": m_num,
                            "module_title": s.module_progress.module.title,
                            "submission_type": s.submission_type,
                            "version": s.version,
                            "payload_json": s.payload_json,
                        }
                    )

        return {
            "module_number": module_number,
            "practice_brand": brand_data,
            "prior_deliverables": prior_deliverables,
        }
