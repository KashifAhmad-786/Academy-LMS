import { z } from "zod";

const uuidSchema = z.string().uuid("Invalid ID format.");
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD.");
const timeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Time must be HH:MM.");

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const branchSchema = z.object({
  name: z.string().trim().min(2, "Branch name is required.").max(100),
  code: z
    .string()
    .trim()
    .min(2, "Branch code is required.")
    .max(20)
    .transform((v) => v.toUpperCase()),
  address: z.string().trim().max(250).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  is_active: z.boolean().optional().default(true),
});

export const createTeacherSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters.")
    .max(72),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  branch_id: uuidSchema,
});

export const batchSchema = z.object({
  branch_id: uuidSchema,
  teacher_id: uuidSchema.optional().or(z.literal("")),
  name: z.string().trim().min(2, "Batch name is required.").max(120),
  subject: z.string().trim().max(100).optional().or(z.literal("")),
  is_active: z.boolean().optional().default(true),
});

export const parentSchema = z.object({
  branch_id: uuidSchema,
  full_name: z.string().trim().min(2, "Parent name is required.").max(120),
  email: z.string().trim().email("Enter a valid parent email."),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const studentSchema = z.object({
  branch_id: uuidSchema,
  batch_id: uuidSchema,
  parent_id: uuidSchema,
  full_name: z.string().trim().min(2, "Student name is required.").max(120),
  email: z.string().trim().email("Enter a valid student email."),
  roll_number: z.string().trim().max(40).optional().or(z.literal("")),
  is_active: z.boolean().optional().default(true),
});

export const timetableSchema = z
  .object({
    branch_id: uuidSchema,
    batch_id: uuidSchema,
    teacher_id: uuidSchema,
    day_of_week: z.coerce.number().int().min(0).max(6),
    start_time: timeSchema,
    end_time: timeSchema,
    room: z.string().trim().max(60).optional().or(z.literal("")),
    is_active: z.boolean().optional().default(true),
  })
  .refine((data) => data.end_time.slice(0, 5) > data.start_time.slice(0, 5), {
    message: "End time must be after start time.",
    path: ["end_time"],
  });

export const attendanceItemSchema = z.object({
  student_id: uuidSchema,
  status: z.enum(["present", "absent", "late"]),
  notes: z.string().trim().max(250).optional().or(z.literal("")),
});

export const saveAttendanceSchema = z.object({
  batch_id: uuidSchema,
  date: dateSchema,
  records: z.array(attendanceItemSchema).min(1, "No attendance rows provided."),
});

export const messageLogCallbackSchema = z.object({
  branch_id: uuidSchema.nullable().optional(),
  message_type: z.enum(["absence_alert", "class_reminder"]),
  dedupe_key: z.string().trim().min(3).max(200),
  recipient_email: z.string().trim().email(),
  subject: z.string().trim().min(1).max(250),
  status: z.enum(["pending", "sent", "failed"]),
  error_message: z.string().trim().max(1000).nullable().optional(),
  attendance_id: uuidSchema.nullable().optional(),
  timetable_id: uuidSchema.nullable().optional(),
});
