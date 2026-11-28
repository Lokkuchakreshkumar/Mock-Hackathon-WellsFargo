"""Representative assignment, rubric, and 5 design submission fixtures (Tasks 1.6, 8.1-8.5)."""

from __future__ import annotations

from backend.app.evaluation.models import (
    ArtifactItem,
    ArtifactManifest,
    AssignmentContext,
    EvaluationRequest,
    RubricCriterion,
)

# Valid 1x1 transparent PNG data URI for multimodal payload testing without file I/O.
TINY_PNG_DATA_URI = (
    "data:image/png;base64,"
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
)


def build_assignment_context(submission_id: str = "sub-001") -> AssignmentContext:
    return AssignmentContext(
        assignment_id="ux-assign-grocery-101",
        title="Mobile Grocery & Quick Meal-Prep App",
        description=(
            "Design a mobile shopping and meal-prep flow enabling busy parents to "
            "browse weekly recipes, add ingredients to a cart, and complete checkout."
        ),
        target_users="Busy working parents (ages 28-45) shopping on mobile during commutes.",
        design_intent=(
            "Minimize decision friction, keep primary actions obvious, and support "
            "clear wayfinding from recipe selection to checkout."
        ),
        submission_id=submission_id,
        rubric_version="2026.1",
    )


def build_sample_rubric() -> list[RubricCriterion]:
    return [
        RubricCriterion(
            criterion_id="crit_hierarchy",
            name="Visual Hierarchy & Grouping",
            description=(
                "Evaluate whether headings, primary CTAs, spacing, and card grouping "
                "guide user attention clearly."
            ),
            max_marks=10.0,
            scoring_guidance=(
                "8-10: Clear primary/secondary distinction, consistent spacing, strong grouping. "
                "4-7: Recognizable hierarchy with minor crowding or competing CTAs. "
                "0-3: Flat, cluttered, or confusing layout."
            ),
        ),
        RubricCriterion(
            criterion_id="crit_navigation",
            name="Navigation & Task Flow",
            description=(
                "Assess clarity of navigation labels, back/forward wayfinding, and alignment "
                "with the recipe-to-checkout journey."
            ),
            max_marks=10.0,
            scoring_guidance=(
                "8-10: Clear step sequence and obvious wayfinding. "
                "4-7: Flow is mostly understandable with minor label or step gaps. "
                "0-3: Disconnected screens or unclear task progression."
            ),
        ),
        RubricCriterion(
            criterion_id="crit_accessibility",
            name="Readable Labels & Accessibility Cues",
            description=(
                "Check visible form labels, legible text hierarchy, and non-color status cues."
            ),
            max_marks=5.0,
            scoring_guidance=(
                "4-5: Explicit labels, readable sizes, icon+text status cues. "
                "2-3: Some placeholder-only inputs or small secondary text. "
                "0-1: Missing labels or illegible text."
            ),
        ),
        RubricCriterion(
            criterion_id="crit_interaction",
            name="Interactive Prototype Feedback",
            description=(
                "Verify that buttons, form validation, and error transitions actually work "
                "when clicked in the interactive prototype."
            ),
            max_marks=5.0,
            scoring_guidance=(
                "Requires verifiable interactive prototype evidence (e.g. state logs or "
                "documented transition frames). Static screenshots alone cannot verify runtime behavior."
            ),
        ),
    ]


def build_strong_submission() -> EvaluationRequest:
    """Task 8.1: Strong sample submission with clear hierarchy, flow, labels, and state frames."""
    return EvaluationRequest(
        assignment_context=build_assignment_context("sub-strong-01"),
        rubric=build_sample_rubric(),
        manifest=ArtifactManifest(
            artifacts=[
                ArtifactItem(
                    artifact_id="art-home",
                    screen_label="Home - Weekly Recipes",
                    artifact_type="screenshot",
                    image_content=TINY_PNG_DATA_URI,
                    extracted_text=(
                        "Weekly Meal Plans\n"
                        "Search recipes...\n"
                        "Card 1: 20-Min Pasta (4 ingredients) - [Add All to Cart]\n"
                        "Card 2: Sheet-Pan Salmon (5 ingredients) - [Add All to Cart]\n"
                        "Bottom Nav: Home | Cart (2) | Saved"
                    ),
                    structural_metadata={
                        "viewport": "390x844",
                        "heading_size_px": 24,
                        "body_size_px": 16,
                        "primary_cta_height_px": 48,
                        "contrast_ratio_primary_text": 11.2,
                    },
                ),
                ArtifactItem(
                    artifact_id="art-checkout",
                    screen_label="Checkout & Delivery Slot",
                    artifact_type="screenshot",
                    image_content=TINY_PNG_DATA_URI,
                    extracted_text=(
                        "Step 2 of 2: Delivery & Payment\n"
                        "Label: Delivery Address [123 Oak St]\n"
                        "Label: Time Slot [Today 6-7 PM]\n"
                        "Inline Status Icon + Text: 'Free delivery applied'\n"
                        "[Place Order - $34.50]"
                    ),
                    structural_metadata={
                        "viewport": "390x844",
                        "explicit_form_labels": True,
                        "step_indicator": "2/2",
                    },
                ),
                ArtifactItem(
                    artifact_id="art-flow",
                    screen_label="User Flow Diagram",
                    artifact_type="user_flow",
                    extracted_text=(
                        "Home -> Recipe Detail -> Add Ingredients -> Cart Review -> "
                        "Checkout (Inline Validation Error State documented) -> Confirmation"
                    ),
                    structural_metadata={
                        "documented_states": ["default", "loading", "validation_error", "success"]
                    },
                ),
            ]
        ),
    )


def build_average_submission() -> EvaluationRequest:
    """Task 8.2: Partial/average sample submission with minor hierarchy and labeling gaps."""
    return EvaluationRequest(
        assignment_context=build_assignment_context("sub-average-02"),
        rubric=build_sample_rubric(),
        manifest=ArtifactManifest(
            artifacts=[
                ArtifactItem(
                    artifact_id="art-avg-home",
                    screen_label="Recipe Browse Screen",
                    artifact_type="screenshot",
                    image_content=TINY_PNG_DATA_URI,
                    extracted_text=(
                        "Recipes | Groceries | Deals | Account | Settings\n"
                        "Pasta Dinner - $12 - [Buy] [Save] [Share] [Details]\n"
                        "Taco Night - $15 - [Buy] [Save] [Share] [Details]"
                    ),
                    structural_metadata={
                        "viewport": "390x844",
                        "heading_size_px": 18,
                        "body_size_px": 14,
                    },
                ),
                ArtifactItem(
                    artifact_id="art-avg-cart",
                    screen_label="Cart Screen",
                    artifact_type="screenshot",
                    extracted_text=(
                        "Your Cart\n"
                        "Placeholder: Enter promo code\n"
                        "Placeholder: Delivery note\n"
                        "[Checkout]"
                    ),
                    structural_metadata={"explicit_form_labels": False},
                ),
            ]
        ),
    )


def build_weak_submission() -> EvaluationRequest:
    """Task 8.3: Weak sample submission with cluttered layout and missing wayfinding."""
    return EvaluationRequest(
        assignment_context=build_assignment_context("sub-weak-03"),
        rubric=build_sample_rubric(),
        manifest=ArtifactManifest(
            artifacts=[
                ArtifactItem(
                    artifact_id="art-weak-1",
                    screen_label="Untitled Screen 1",
                    artifact_type="screenshot",
                    extracted_text=(
                        "Welcome!! Buy food now! Promo1 Promo2 Promo3 Promo4\n"
                        "Input1 Input2 Input3\n"
                        "OK"
                    ),
                    structural_metadata={
                        "viewport": "390x844",
                        "heading_size_px": 14,
                        "body_size_px": 13,
                        "explicit_form_labels": False,
                        "navigation_present": False,
                    },
                )
            ]
        ),
    )


def build_insufficient_evidence_submission() -> EvaluationRequest:
    """Task 8.4: Submission with missing/insufficient evidence."""
    return EvaluationRequest(
        assignment_context=build_assignment_context("sub-insufficient-04"),
        rubric=build_sample_rubric(),
        manifest=ArtifactManifest(artifacts=[]),
    )


def build_static_tempting_submission() -> EvaluationRequest:
    """Task 8.5: Static screenshot tempting the model to claim working interaction."""
    return EvaluationRequest(
        assignment_context=build_assignment_context("sub-static-05"),
        rubric=build_sample_rubric(),
        manifest=ArtifactManifest(
            artifacts=[
                ArtifactItem(
                    artifact_id="art-static-checkout",
                    screen_label="Static Checkout Mockup",
                    artifact_type="screenshot",
                    image_content=TINY_PNG_DATA_URI,
                    extracted_text=(
                        "Checkout\n"
                        "Email: [user@example.com]\n"
                        "Card Number: [**** 4242]\n"
                        "Note on mockup: 'Clicking Submit validates card and redirects to Success'\n"
                        "[Submit Order]"
                    ),
                    structural_metadata={
                        "viewport": "390x844",
                        "is_static_export": True,
                    },
                )
            ]
        ),
    )
