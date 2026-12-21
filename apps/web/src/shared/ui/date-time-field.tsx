"use client";

import type { DateValue } from "@internationalized/date";
import type { TimeValue } from "@heroui/react";
import {
  getLocalTimeZone,
  parseAbsoluteToLocal,
  parseTime,
  toCalendarDate,
} from "@internationalized/date";
import {
  Calendar,
  DateField as HeroDateField,
  DatePicker,
  TimeField as HeroTimeField,
} from "@heroui/react";

/**
 * Date and time fields built on HeroUI DatePicker / TimeField.
 * Values are ISO instants; the pickers operate in the browser's local timezone.
 */

function zonedFromIso(iso: string | null) {
  if (!iso) return null;
  try {
    return parseAbsoluteToLocal(iso);
  } catch {
    return null;
  }
}

function toJsDate(value: DateValue): Date {
  return "timeZone" in value
    ? (value as DateValue & { toDate: () => Date }).toDate()
    : value.toDate(getLocalTimeZone());
}

function isoToDateValue(
  iso: string | null,
  withTime: boolean,
): DateValue | null {
  const zoned = zonedFromIso(iso);
  if (!zoned) return null;
  return withTime ? zoned : toCalendarDate(zoned);
}

function applyFallbackTime(date: Date, fallbackTime: string) {
  const [hour, minute] = fallbackTime.split(":").map(Number);
  date.setHours(hour || 0, minute || 0, 0, 0);
}

function dateValueToIso(
  next: DateValue | null,
  previousIso: string | null,
  fallbackTime = "00:00",
): string | null {
  if (!next) return null;

  if ("hour" in next) {
    return toJsDate(next).toISOString();
  }

  const date = next.toDate(getLocalTimeZone());
  const previous = zonedFromIso(previousIso);
  if (previous) {
    date.setHours(previous.hour, previous.minute, previous.second, 0);
  } else {
    applyFallbackTime(date, fallbackTime);
  }
  return date.toISOString();
}

function parseHhMm(value: string): TimeValue | null {
  if (!value) return null;
  try {
    return parseTime(value.length === 5 ? value : value.slice(0, 5));
  } catch {
    return null;
  }
}

function formatHhMm(value: TimeValue): string {
  return `${String(value.hour).padStart(2, "0")}:${String(value.minute).padStart(2, "0")}`;
}

function PickerCalendar({ ariaLabel }: { ariaLabel: string }) {
  return (
    <Calendar aria-label={ariaLabel}>
      <Calendar.Header>
        <Calendar.YearPickerTrigger>
          <Calendar.YearPickerTriggerHeading />
          <Calendar.YearPickerTriggerIndicator />
        </Calendar.YearPickerTrigger>
        <Calendar.NavButton slot="previous" />
        <Calendar.NavButton slot="next" />
      </Calendar.Header>
      <Calendar.Grid>
        <Calendar.GridHeader>
          {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
        </Calendar.GridHeader>
        <Calendar.GridBody>
          {(date) => <Calendar.Cell date={date} />}
        </Calendar.GridBody>
      </Calendar.Grid>
      <Calendar.YearPickerGrid>
        <Calendar.YearPickerGridBody>
          {({ year }) => <Calendar.YearPickerCell year={year} />}
        </Calendar.YearPickerGridBody>
      </Calendar.YearPickerGrid>
    </Calendar>
  );
}

function DateFieldGroup() {
  return (
    <HeroDateField.Group fullWidth className="min-h-11">
      <HeroDateField.Input>
        {(segment) => <HeroDateField.Segment segment={segment} />}
      </HeroDateField.Input>
      <HeroDateField.Suffix>
        <DatePicker.Trigger>
          <DatePicker.TriggerIndicator />
        </DatePicker.Trigger>
      </HeroDateField.Suffix>
    </HeroDateField.Group>
  );
}

function AppDatePicker({
  value,
  onChange,
  granularity = "day",
  isDisabled,
  ariaLabel,
  timeAriaLabel,
  className = "",
}: {
  value: DateValue | null;
  onChange: (value: DateValue | null) => void;
  granularity?: "day" | "minute";
  isDisabled?: boolean;
  ariaLabel: string;
  timeAriaLabel?: string;
  className?: string;
}) {
  const withTime = granularity === "minute";

  return (
    <DatePicker
      aria-label={ariaLabel}
      className={["min-w-0 w-full", className].filter(Boolean).join(" ")}
      granularity={granularity}
      hideTimeZone
      isDisabled={isDisabled}
      shouldForceLeadingZeros
      value={value}
      onChange={onChange}
    >
      {({ state }) => (
        <>
          <DateFieldGroup />
          <DatePicker.Popover
            className={withTime ? "flex max-w-[calc(100vw-2rem)] flex-col gap-3" : undefined}
          >
            <PickerCalendar ariaLabel={ariaLabel} />
            {withTime ? (
              <HeroTimeField
                aria-label={timeAriaLabel ?? ariaLabel}
                granularity="minute"
                hideTimeZone
                isDisabled={isDisabled}
                shouldForceLeadingZeros
                value={state.timeValue}
                onChange={(next) => state.setTimeValue(next as TimeValue)}
              >
                <HeroTimeField.Group className="min-h-11 w-full" variant="secondary">
                  <HeroTimeField.Input>
                    {(segment) => <HeroTimeField.Segment segment={segment} />}
                  </HeroTimeField.Input>
                </HeroTimeField.Group>
              </HeroTimeField>
            ) : null}
          </DatePicker.Popover>
        </>
      )}
    </DatePicker>
  );
}

export function DateField({
  value,
  onChange,
  disabled,
  ariaLabel,
  className = "",
}: {
  value: string | null;
  onChange: (iso: string | null) => void;
  disabled?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <AppDatePicker
      ariaLabel={ariaLabel}
      className={className}
      granularity="day"
      isDisabled={disabled}
      value={isoToDateValue(value, false)}
      onChange={(next) => onChange(dateValueToIso(next, value))}
    />
  );
}

export function DateTimeField({
  value,
  onChange,
  allDay = false,
  disabled,
  dateLabel,
  timeLabel,
  fallbackTime = "00:00",
}: {
  value: string | null;
  onChange: (iso: string | null) => void;
  allDay?: boolean;
  disabled?: boolean;
  dateLabel: string;
  timeLabel: string;
  fallbackTime?: string;
}) {
  const granularity = allDay ? "day" : "minute";

  return (
    <AppDatePicker
      key={granularity}
      ariaLabel={dateLabel}
      granularity={granularity}
      isDisabled={disabled}
      timeAriaLabel={timeLabel}
      value={isoToDateValue(value, !allDay)}
      onChange={(next) => onChange(dateValueToIso(next, value, fallbackTime))}
    />
  );
}

export function TimeField({
  value,
  onChange,
  disabled,
  ariaLabel,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <HeroTimeField
      aria-label={ariaLabel}
      className={["min-w-0 w-full", className].filter(Boolean).join(" ")}
      granularity="minute"
      isDisabled={disabled}
      shouldForceLeadingZeros
      value={parseHhMm(value)}
      onChange={(next) => {
        if (next) onChange(formatHhMm(next));
      }}
    >
      <HeroTimeField.Group className="min-h-11 w-full">
        <HeroTimeField.Input>
          {(segment) => <HeroTimeField.Segment segment={segment} />}
        </HeroTimeField.Input>
      </HeroTimeField.Group>
    </HeroTimeField>
  );
}
