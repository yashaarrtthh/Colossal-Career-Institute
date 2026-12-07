import { z } from "zod";

export const enquirySchema = z.object({
  submissionId: z.uuid(),
  studentName: z.string().trim().min(2, "Please enter the student's name.").max(100),
  guardianName: z.string().trim().min(2, "Please enter a parent or guardian name.").max(100),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z.union([z.email(), z.literal("")]).optional(),
  classLevel: z.enum(["9", "10", "11", "12", "Other"]),
  targetExam: z.enum(["JEE Main & Advanced", "NEET UG", "Foundation", "School academics", "Not sure yet"]),
  learningMode: z.enum(["Offline", "Online", "Either / need guidance"]),
  message: z.string().trim().max(1000).optional().default(""),
  website: z.string().optional().default(""),
});

export type EnquiryInput = z.infer<typeof enquirySchema>;
