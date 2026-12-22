export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "admin" | "teacher";
export type AttendanceStatus = "present" | "absent" | "late";
export type MessageType = "absence_alert" | "class_reminder";
export type MessageStatus = "pending" | "sent" | "failed";

export interface BranchRow {
  id: string;
  name: string;
  code: string;
  address: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileRow {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string | null;
  branch_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BatchRow {
  id: string;
  branch_id: string;
  teacher_id: string | null;
  name: string;
  subject: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ParentRow {
  id: string;
  branch_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentRow {
  id: string;
  branch_id: string;
  batch_id: string;
  parent_id: string;
  full_name: string;
  email: string;
  roll_number: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimetableRow {
  id: string;
  branch_id: string;
  batch_id: string;
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRow {
  id: string;
  branch_id: string;
  batch_id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  marked_by: string | null;
  alert_sent: boolean;
  alert_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageLogRow {
  id: string;
  branch_id: string | null;
  message_type: MessageType;
  dedupe_key: string;
  recipient_email: string;
  subject: string;
  status: MessageStatus;
  error_message: string | null;
  attendance_id: string | null;
  timetable_id: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceSummaryViewRow {
  branch_id: string;
  branch_name: string;
  batch_id: string;
  batch_name: string;
  date: string;
  present_count: number;
  absent_count: number;
  late_count: number;
  total_count: number;
  alerts_sent_count: number;
}

export interface Database {
  public: {
    Tables: {
      branches: {
        Row: BranchRow;
        Insert: Omit<BranchRow, "id" | "is_active" | "created_at" | "updated_at"> & {
          id?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<BranchRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: ProfileRow;
        Insert: Omit<ProfileRow, "phone" | "branch_id" | "is_active" | "created_at" | "updated_at"> & {
          phone?: string | null;
          branch_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ProfileRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      batches: {
        Row: BatchRow;
        Insert: Omit<BatchRow, "id" | "teacher_id" | "subject" | "is_active" | "created_at" | "updated_at"> & {
          id?: string;
          teacher_id?: string | null;
          subject?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<BatchRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "batches_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "batches_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      parents: {
        Row: ParentRow;
        Insert: Omit<ParentRow, "id" | "phone" | "created_at" | "updated_at"> & {
          id?: string;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ParentRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "parents_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
        ];
      };
      students: {
        Row: StudentRow;
        Insert: Omit<StudentRow, "id" | "roll_number" | "is_active" | "created_at" | "updated_at"> & {
          id?: string;
          roll_number?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<StudentRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "students_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
        ];
      };
      timetable: {
        Row: TimetableRow;
        Insert: Omit<TimetableRow, "id" | "room" | "is_active" | "created_at" | "updated_at"> & {
          id?: string;
          room?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<TimetableRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "timetable_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "timetable_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "timetable_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance: {
        Row: AttendanceRow;
        Insert: Omit<
          AttendanceRow,
          "id" | "notes" | "marked_by" | "alert_sent" | "alert_sent_at" | "created_at" | "updated_at"
        > & {
          id?: string;
          notes?: string | null;
          marked_by?: string | null;
          alert_sent?: boolean;
          alert_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<AttendanceRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_batch_id_fkey";
            columns: ["batch_id"];
            isOneToOne: false;
            referencedRelation: "batches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_marked_by_fkey";
            columns: ["marked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_log: {
        Row: MessageLogRow;
        Insert: Omit<
          MessageLogRow,
          | "id"
          | "branch_id"
          | "status"
          | "error_message"
          | "attendance_id"
          | "timetable_id"
          | "sent_at"
          | "created_at"
          | "updated_at"
        > & {
          id?: string;
          branch_id?: string | null;
          status?: MessageStatus;
          error_message?: string | null;
          attendance_id?: string | null;
          timetable_id?: string | null;
          sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<MessageLogRow, "id" | "created_at" | "updated_at">> & {
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_log_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_log_attendance_id_fkey";
            columns: ["attendance_id"];
            isOneToOne: false;
            referencedRelation: "attendance";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_log_timetable_id_fkey";
            columns: ["timetable_id"];
            isOneToOne: false;
            referencedRelation: "timetable";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      attendance_summary_view: {
        Row: AttendanceSummaryViewRow;
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
