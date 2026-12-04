import { z } from "zod";
import { normalizeAuthDomain } from "@/lib/domain-parser";
import type { DomainJsonField, DomainOverviewField } from "@/lib/domain-types";

const USER_CONTACT_TYPES = ["owner", "technical", "management", "billing"] as const;
const USER_CONTACT_MODES = ["company", "personal"] as const;
const USER_CONTACT_GENDERS = ["male", "female", "other"] as const;

const DOMAIN_FIELDS: Array<DomainJsonField | DomainOverviewField> = [
  "dns_records_json",
  "name_servers_json",
  "child_dns_json",
  "email_forwards_json",
  "security_services_json",
  "two_factor_enabled",
  "owner_name",
  "owner_address",
  "owner_phone",
  "owner_email",
  "owner_postcode",
  "registration_date",
  "expiry_date",
  "estimated_value",
  "domain_status",
  "protection_level",
  "profile_cccd_verified",
  "profile_declaration_verified",
  "profile_owner_verified",
  "profile_domain_verified",
  "redemption_days",
  "pending_delete_days",
];

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Vui lòng nhập tên người dùng."),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

const loginDomainNameSchema = z.string().trim().max(2048).transform(normalizeAuthDomain).pipe(
  z.string().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/, "Tên miền không hợp lệ."),
);
export const loginDomainSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), domain: loginDomainNameSchema }),
  z.object({
    action: z.literal("verify"), domain: loginDomainNameSchema,
    challengeId: z.string().regex(/^[a-f0-9]{64}$/),
    code: z.string().trim().regex(/^[0-9]{6}$/, "Mã đăng nhập phải gồm 6 chữ số."),
  }),
  z.object({ action: z.literal("password"), domain: loginDomainNameSchema, password: z.string().min(1).max(4096) }),
]);

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, "Vui lòng nhập email hoặc tên người dùng."),
});

export const forgotPasswordDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập tên miền.")
    .regex(
      /^(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9.\-]*\.[a-z]{2,}(?:\/.*)?$/i,
      "Tên miền không hợp lệ.",
    ),
  email: z.string().trim().email("Email không hợp lệ."),
});

export const registerSchema = z
  .object({
    username: z.string().trim().min(3, "Tên người dùng tối thiểu 3 ký tự."),
    email: z.string().trim().email("Email không hợp lệ."),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự."),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp.",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "Vui lòng nhập mật khẩu cũ."),
  newPassword: z.string().min(1, "Vui lòng nhập mật khẩu mới."),
  confirmPassword: z.string().min(1, "Vui lòng nhập xác nhận mật khẩu."),
});

export const sendEmailVerificationSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").toLowerCase(),
});

export const verifyEmailSchema = z.object({
  code: z.string().trim().regex(/^[0-9]{6}$/, "Mã xác thực phải gồm 6 chữ số."),
});

export const saveDomainTabSchema = z.object({
  domainId: z.number().int().positive(),
  field: z.enum(DOMAIN_FIELDS as [string, ...string[]]),
  payload: z.unknown(),
});

export const linkDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập tên miền.")
    .regex(
      /^(?:https?:\/\/)?(?:www\.)?[a-z0-9][a-z0-9.\-]*\.[a-z]{2,}(?:\/.*)?$/i,
      "Tên miền không hợp lệ.",
    )
    .transform(normalizeAuthDomain),
  force: z.boolean().optional(),
});

export const saveUserContactSchema = z
  .object({
    id: z.number().int().positive().optional(),
    domainId: z.number().int().positive().optional(),
    contactType: z.enum(USER_CONTACT_TYPES),
    contactMode: z.enum(USER_CONTACT_MODES).optional(),
    fullName: z.string().trim().optional(),
    gender: z.enum(USER_CONTACT_GENDERS).optional().or(z.literal("")),
    birthday: z.string().trim().optional(),
    identityNumber: z.string().trim().optional(),
    companyName: z.string().trim().optional(),
    taxCode: z.string().trim().optional(),
    country: z.string().trim().optional(),
    province: z.string().trim().optional(),
    ward: z.string().trim().optional(),
    email: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    fax: z.string().trim().optional(),
    address: z.string().trim().optional(),
    postalCode: z.string().trim().optional(),
  })
  .passthrough()
  .superRefine((data, ctx) => {
    if (data.contactType !== "owner" && data.contactMode === "company") {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Technical, management và billing phải là contact cá nhân", path: ["contactMode"] });
    }

    if (data.contactMode === "company") {
      if (!data.companyName) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Vui lòng nhập tên công ty", path: ["companyName"] });
      }
      if (!data.taxCode) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Vui lòng nhập mã số thuế", path: ["taxCode"] });
      }
    } else if (!data.fullName) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Vui lòng nhập họ ten chủ thể", path: ["fullName"] });
    }

    if (data.birthday && !/^\d{4}-\d{2}-\d{2}$/.test(data.birthday)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ngày sinh không hợp lệ", path: ["birthday"] });
    }

    if (data.email && !/^\S+@\S+\.\S+$/.test(data.email)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Email không hợp lệ", path: ["email"] });
    }
  });

export const deleteUserContactSchema = z.object({
  id: z.number().int().positive(),
});

export function parseBodyOrThrow<T>(schema: z.ZodSchema<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new Error(firstIssue?.message || "Dữ liệu không hợp lệ.");
  }
  return parsed.data;
}
