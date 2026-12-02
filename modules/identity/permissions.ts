import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

/**
 * Vai trò và quyền. Người soạn không tự duyệt được bài của mình:
 * quyền "publish" chỉ có ở reviewer và admin, và tầng nghiệp vụ phải kiểm tra
 * thêm người duyệt khác người soạn.
 */
export const statements = {
  ...defaultStatements,
  content: ["create", "edit", "submit", "review", "publish", "archive"],
  import: ["run"],
  report: ["resolve"],
  ai: ["generate", "view_usage"],
} as const;

export const ac = createAccessControl(statements);

export const roles = {
  learner: ac.newRole({}),
  editor: ac.newRole({
    content: ["create", "edit", "submit"],
    ai: ["generate"],
  }),
  reviewer: ac.newRole({
    content: ["create", "edit", "submit", "review", "publish", "archive"],
    report: ["resolve"],
    ai: ["generate"],
  }),
  admin: ac.newRole({
    ...adminAc.statements,
    content: ["create", "edit", "submit", "review", "publish", "archive"],
    import: ["run"],
    report: ["resolve"],
    ai: ["generate", "view_usage"],
  }),
};

export type Role = keyof typeof roles;
