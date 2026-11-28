"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleCheck,
  ClipboardList,
  Clock,
  Info,
  LoaderCircle,
  Lock,
} from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ApiError,
  FIELD_LIMITS,
  submitProblem,
  type DesiredSolution,
  type ProblemCategory,
  type ProblemField,
  type ProblemFrequency,
  type ProblemInput,
  type ProblemRecord,
  type ProblemSeverity,
} from "@/lib/api/problems";
import { cn } from "@/lib/utils";

const CATEGORY_OPTIONS: { value: ProblemCategory; label: string }[] = [
  { value: "technology", label: "Technology" },
  { value: "education", label: "Education" },
  { value: "productivity", label: "Productivity" },
  { value: "business", label: "Business" },
  { value: "finance", label: "Finance" },
  { value: "lifestyle", label: "Lifestyle" },
  { value: "healthcare", label: "Healthcare" },
  { value: "other", label: "Other" },
];

const FREQUENCY_OPTIONS: {
  value: ProblemFrequency;
  label: string;
  description: string;
}[] = [
  { value: "rarely", label: "Rarely", description: "A few times a year" },
  {
    value: "occasionally",
    label: "Occasionally",
    description: "Roughly once a month",
  },
  { value: "frequently", label: "Frequently", description: "Every week" },
  { value: "daily", label: "Daily", description: "Part of my routine" },
  {
    value: "constant",
    label: "Constantly",
    description: "Several times a day",
  },
];

const SEVERITY_OPTIONS: {
  value: ProblemSeverity;
  label: string;
  description: string;
}[] = [
  { value: "low", label: "Minor", description: "Annoying, not blocking" },
  {
    value: "moderate",
    label: "Moderate",
    description: "Wastes time every week",
  },
  {
    value: "high",
    label: "Significant",
    description: "Slows down work or daily life",
  },
  {
    value: "severe",
    label: "Severe",
    description: "Blocks essential tasks",
  },
];

const DESIRED_OPTIONS: { value: DesiredSolution; label: string }[] = [
  { value: "existing_tool", label: "An existing tool I can use" },
  { value: "professional_service", label: "A professional service" },
  { value: "community_advice", label: "Advice from the community" },
  { value: "new_product", label: "A new product worth building" },
  { value: "not_sure", label: "Not sure yet" },
];

const FIELD_IDS: Record<ProblemField, string> = {
  title: "problem-title",
  description: "problem-description",
  category: "problem-category",
  targetAudience: "problem-audience",
  frequency: "problem-frequency",
  severity: "problem-severity",
  attemptedSolutions: "problem-attempted",
  desiredSolution: "problem-desired",
};

interface FormValues {
  title: string;
  description: string;
  category: ProblemCategory | "";
  targetAudience: string;
  frequency: ProblemFrequency | "";
  severity: ProblemSeverity | "";
  attemptedSolutions: string;
  desiredSolution: DesiredSolution | "";
  isAnonymous: boolean;
}

const INITIAL_VALUES: FormValues = {
  title: "",
  description: "",
  category: "",
  targetAudience: "",
  frequency: "",
  severity: "",
  attemptedSolutions: "",
  desiredSolution: "",
  isAnonymous: false,
};

function validateProblem(
  values: FormValues,
): Partial<Record<ProblemField, string>> {
  const errors: Partial<Record<ProblemField, string>> = {};

  if (values.title.trim().length < FIELD_LIMITS.title.min) {
    errors.title = `Use at least ${FIELD_LIMITS.title.min} characters.`;
  }
  if (values.description.trim().length < FIELD_LIMITS.description.min) {
    errors.description = `Add at least ${FIELD_LIMITS.description.min} characters so the problem is clear.`;
  }
  if (!values.category) {
    errors.category = "Choose the closest category.";
  }
  if (values.targetAudience.trim().length < FIELD_LIMITS.targetAudience.min) {
    errors.targetAudience = "Tell us who else runs into this.";
  }
  if (!values.frequency) {
    errors.frequency = "Pick how often this happens.";
  }
  if (!values.severity) {
    errors.severity = "Pick how much this affects daily life.";
  }
  if (
    values.attemptedSolutions.trim().length >
    FIELD_LIMITS.attemptedSolutions.max
  ) {
    errors.attemptedSolutions = `Keep this under ${FIELD_LIMITS.attemptedSolutions.max.toLocaleString("en-US")} characters.`;
  }
  if (!values.desiredSolution) {
    errors.desiredSolution = "Pick the kind of solution you want.";
  }

  return errors;
}

function toPayload(values: FormValues): ProblemInput {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category as ProblemCategory,
    target_audience: values.targetAudience.trim(),
    frequency: values.frequency as ProblemFrequency,
    severity: values.severity as ProblemSeverity,
    attempted_solutions: values.attemptedSolutions.trim(),
    desired_solution: values.desiredSolution as DesiredSolution,
    is_anonymous: values.isAnonymous,
  };
}

function CharacterCount({ current, max }: { current: number; max: number }) {
  const nearLimit = current > max * 0.9;

  return (
    <span
      className={cn(
        "text-[11px] tabular-nums",
        nearLimit ? "text-amber-300" : "text-muted-foreground/70",
      )}
    >
      {current.toLocaleString("en-US")}/{max.toLocaleString("en-US")}
    </span>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  counter,
  optional = false,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  counter?: ReactNode;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
          {optional ? (
            <span className="ml-2 text-[11px] font-normal text-muted-foreground">
              Optional
            </span>
          ) : (
            <span
              className="ml-0.5 text-brand-indigo"
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
        {counter}
      </div>
      {hint ? (
        <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs text-rose-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceGroup({
  id,
  legend,
  name,
  options,
  value,
  onChange,
  error,
  columns = "two",
}: {
  id: string;
  legend: string;
  name: string;
  options: { value: string; label: string; description?: string }[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  columns?: "two" | "three";
}) {
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="text-sm font-medium text-foreground">
        {legend}
        <span className="ml-0.5 text-brand-indigo" aria-hidden="true">
          *
        </span>
      </legend>
      <div
        className={cn(
          "mt-3 grid gap-2",
          columns === "three"
            ? "sm:grid-cols-2 lg:grid-cols-3"
            : "sm:grid-cols-2",
        )}
      >
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors duration-200",
                "focus-within:ring-2 focus-within:ring-ring/60 focus-within:ring-offset-2 focus-within:ring-offset-background",
                selected
                  ? "border-brand-indigo/50 bg-brand-indigo/[0.08]"
                  : "border-white/[0.08] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border transition-colors",
                  selected
                    ? "border-brand-indigo bg-brand-indigo"
                    : "border-white/25 bg-transparent",
                )}
              >
                {selected ? (
                  <span className="size-1.5 rounded-full bg-white" />
                ) : null}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-foreground">
                  {option.label}
                </span>
                {option.description ? (
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                    {option.description}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-xs text-rose-300" role="alert">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-[11px] font-semibold tracking-[0.16em] text-brand-indigo uppercase">
          {title}
        </h2>
        {description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function SubmitProblemForm() {
  const { account, refresh } = useAccount();
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Partial<Record<ProblemField, string>>>(
    {},
  );
  const [status, setStatus] = useState<"idle" | "submitting" | "success">(
    "idle",
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [created, setCreated] = useState<ProblemRecord | null>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "success") {
      successRef.current?.focus();
    }
  }, [status]);

  function updateField<K extends ProblemField>(
    field: K,
    value: FormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleBlur(field: ProblemField) {
    const fieldErrors = validateProblem(values);
    setErrors((current) => {
      const next = { ...current };
      if (fieldErrors[field]) next[field] = fieldErrors[field];
      else delete next[field];
      return next;
    });
  }

  function focusFirstError(nextErrors: Partial<Record<ProblemField, string>>) {
    const first = Object.keys(nextErrors)[0] as ProblemField | undefined;
    if (!first) return;

    if (first === "frequency" || first === "severity") {
      document
        .querySelector<HTMLInputElement>(`input[name="${first}"]`)
        ?.focus();
      return;
    }

    document.getElementById(FIELD_IDS[first])?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validateProblem(values);
    setErrors(nextErrors);
    setServerError(null);

    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setStatus("submitting");

    try {
      const record = await submitProblem(toPayload(values));
      if (account) refresh();
      setCreated(record);
      setStatus("success");
    } catch (error) {
      if (error instanceof ApiError) {
        if (Object.keys(error.fieldErrors).length > 0) {
          setErrors((current) => ({ ...current, ...error.fieldErrors }));
        }
        setServerError(error.message);
      } else {
        setServerError(
          "Something went wrong while submitting your problem. Please try again.",
        );
      }
      setStatus("idle");
    }
  }

  function resetForm() {
    setValues(INITIAL_VALUES);
    setErrors({});
    setServerError(null);
    setCreated(null);
    setStatus("idle");
    requestAnimationFrame(() => {
      document.getElementById(FIELD_IDS.title)?.focus();
    });
  }

  if (status === "success" && created) {
    const categoryLabel =
      CATEGORY_OPTIONS.find((option) => option.value === created.category)
        ?.label ?? created.category;
    const submittedAt = new Date(created.created_at).toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        data-testid="submit-success"
        className="rounded-3xl border border-emerald-400/20 bg-emerald-400/[0.04] p-6 shadow-[0_30px_80px_-50px_rgba(0,0,0,0.9)] outline-none backdrop-blur-sm sm:p-8 lg:p-10"
      >
        <span className="grid size-14 place-items-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10">
          <CircleCheck className="size-7 text-emerald-300" aria-hidden="true" />
        </span>

        <h2 className="mt-6 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Your problem is live.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Your problem is now in Explore. People can read it and share ideas in the discussion.
        </p>

        <dl className="mt-6 grid gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:grid-cols-2 sm:p-5">
          <div className="sm:col-span-2">
            <dt className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Problem
            </dt>
            <dd className="mt-1 text-sm leading-snug font-medium break-words text-foreground">
              {created.title}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Reference
            </dt>
            <dd className="mt-1 text-sm text-foreground">#{created.id}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Category
            </dt>
            <dd className="mt-1 text-sm text-foreground">{categoryLabel}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Submitted
            </dt>
            <dd className="mt-1 text-sm text-foreground">{submittedAt}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Anonymous label
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-foreground">
              {created.is_anonymous ? (
                <>
                  <Lock className="size-3.5 text-brand-indigo" aria-hidden="true" />
                  Anonymous
                </>
              ) : (
                "Off"
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button type="button" size="lg" onClick={resetForm}>
            Submit another problem
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link href={`/problems/${created.id}`}>View your problem</Link>
          </Button>
        </div>

        <Link href={`/solutions?from=${created.id}#recommendations`} className="studio-link mt-5 text-primary">Find tools for this problem</Link>
      </div>
    );
  }

  return (
    <div className="studio-panel p-5 sm:p-7 lg:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-muted-foreground">
          <ClipboardList className="size-3.5" aria-hidden="true" />
          Problem submission
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" />
          About 3 minutes
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        data-testid="submit-problem-form"
        className="mt-7 space-y-7"
      >
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-sm leading-relaxed text-rose-100"
          >
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{serverError}</p>
          </div>
        ) : null}

        <FormSection
          title="The problem"
          description="Describe it the way you would explain it to a colleague."
        >
          <Field
            id={FIELD_IDS.title}
            label="Problem title"
            hint="A specific title makes the problem easier to find."
            error={errors.title}
            counter={
              <CharacterCount
                current={values.title.length}
                max={FIELD_LIMITS.title.max}
              />
            }
          >
            <Input
              id={FIELD_IDS.title}
              value={values.title}
              onChange={(event) =>
                updateField("title", event.target.value)
              }
              onBlur={() => handleBlur("title")}
              maxLength={FIELD_LIMITS.title.max}
              placeholder="e.g. Our clinic loses appointment calls during lunch"
              autoComplete="off"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? `${FIELD_IDS.title}-error` : undefined
              }
            />
          </Field>

          <Field
            id={FIELD_IDS.description}
            label="Detailed description"
            hint="What happens, when it happens, and what it costs you or your team."
            error={errors.description}
            counter={
              <CharacterCount
                current={values.description.length}
                max={FIELD_LIMITS.description.max}
              />
            }
          >
            <Textarea
              id={FIELD_IDS.description}
              value={values.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              onBlur={() => handleBlur("description")}
              maxLength={FIELD_LIMITS.description.max}
              rows={6}
              placeholder="Walk us through the situation. Include the steps, the people involved and anything that makes it harder to solve."
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description
                  ? `${FIELD_IDS.description}-error`
                  : undefined
              }
            />
          </Field>

          <Field
            id={FIELD_IDS.category}
            label="Category"
            error={errors.category}
          >
            <Select
              id={FIELD_IDS.category}
              value={values.category}
              onChange={(event) =>
                updateField(
                  "category",
                  event.target.value as FormValues["category"],
                )
              }
              onBlur={() => handleBlur("category")}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={
                errors.category ? `${FIELD_IDS.category}-error` : undefined
              }
            >
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </FormSection>

        <div className="h-px bg-white/[0.07]" />

        <FormSection
          title="Context"
          description="This helps us understand how much it matters and who it affects."
        >
          <Field
            id={FIELD_IDS.targetAudience}
            label="Who experiences this problem?"
            hint="Roles, team sizes, life situations — whoever is in the same boat."
            error={errors.targetAudience}
            counter={
              <CharacterCount
                current={values.targetAudience.length}
                max={FIELD_LIMITS.targetAudience.max}
              />
            }
          >
            <Input
              id={FIELD_IDS.targetAudience}
              value={values.targetAudience}
              onChange={(event) =>
                updateField("targetAudience", event.target.value)
              }
              onBlur={() => handleBlur("targetAudience")}
              maxLength={FIELD_LIMITS.targetAudience.max}
              placeholder="e.g. Freelancers and small design studios"
              aria-invalid={Boolean(errors.targetAudience)}
              aria-describedby={
                errors.targetAudience
                  ? `${FIELD_IDS.targetAudience}-error`
                  : undefined
              }
            />
          </Field>

          <ChoiceGroup
            id={FIELD_IDS.frequency}
            legend="How frequently does it occur?"
            name="frequency"
            options={FREQUENCY_OPTIONS}
            value={values.frequency}
            onChange={(value) =>
              updateField("frequency", value as ProblemFrequency)
            }
            error={errors.frequency}
            columns="three"
          />

          <ChoiceGroup
            id={FIELD_IDS.severity}
            legend="How much does it affect daily life?"
            name="severity"
            options={SEVERITY_OPTIONS}
            value={values.severity}
            onChange={(value) =>
              updateField("severity", value as ProblemSeverity)
            }
            error={errors.severity}
          />
        </FormSection>

        <div className="h-px bg-white/[0.07]" />

        <FormSection
          title="Solutions"
          description="What you have tried stops the community from repeating the same advice."
        >
          <Field
            id={FIELD_IDS.attemptedSolutions}
            label="What solutions have you already tried?"
            hint="Tools, workarounds, advice — including the ones that did not work."
            error={errors.attemptedSolutions}
            optional
            counter={
              <CharacterCount
                current={values.attemptedSolutions.length}
                max={FIELD_LIMITS.attemptedSolutions.max}
              />
            }
          >
            <Textarea
              id={FIELD_IDS.attemptedSolutions}
              value={values.attemptedSolutions}
              onChange={(event) =>
                updateField("attemptedSolutions", event.target.value)
              }
              onBlur={() => handleBlur("attemptedSolutions")}
              maxLength={FIELD_LIMITS.attemptedSolutions.max}
              rows={4}
              placeholder="e.g. A shared spreadsheet, a paper logbook, and two reminders on the office whiteboard."
              aria-invalid={Boolean(errors.attemptedSolutions)}
              aria-describedby={
                errors.attemptedSolutions
                  ? `${FIELD_IDS.attemptedSolutions}-error`
                  : undefined
              }
            />
          </Field>

          <Field
            id={FIELD_IDS.desiredSolution}
            label="What kind of solution are you looking for?"
            error={errors.desiredSolution}
          >
            <Select
              id={FIELD_IDS.desiredSolution}
              value={values.desiredSolution}
              onChange={(event) =>
                updateField(
                  "desiredSolution",
                  event.target.value as FormValues["desiredSolution"],
                )
              }
              onBlur={() => handleBlur("desiredSolution")}
              aria-invalid={Boolean(errors.desiredSolution)}
              aria-describedby={
                errors.desiredSolution
                  ? `${FIELD_IDS.desiredSolution}-error`
                  : undefined
              }
            >
              <option value="" disabled>
                Choose the kind of solution
              </option>
              {DESIRED_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </Field>
        </FormSection>

        <label
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors duration-200",
            "focus-within:ring-2 focus-within:ring-ring/60 focus-within:ring-offset-2 focus-within:ring-offset-background",
            values.isAnonymous
              ? "border-brand-indigo/40 bg-brand-indigo/[0.07]"
              : "border-white/[0.08] bg-white/[0.02] hover:border-white/15",
          )}
        >
          <input
            type="checkbox"
            checked={values.isAnonymous}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                isAnonymous: event.target.checked,
              }))
            }
            className="sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
              values.isAnonymous
                ? "border-brand-indigo bg-brand-indigo text-white"
                : "border-white/25 bg-transparent",
            )}
          >
            {values.isAnonymous ? <Check className="size-3.5" /> : null}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Lock className="size-3.5 text-brand-indigo" aria-hidden="true" />
              Submit anonymously
            </span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
              Your problem will be published without attribution. No account is
              needed either way.
            </span>
          </span>
        </label>

        <div className="flex flex-col gap-4 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            Your problem will be visible to anyone.
          </p>
          <Button
            type="submit"
            size="lg"
            disabled={status === "submitting"}
            data-testid="submit-problem-button"
            className="w-full sm:w-auto sm:min-w-52"
          >
            {status === "submitting" ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Submitting…
              </>
            ) : (
              <>
                Submit problem
                <ArrowRight className="size-4" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
