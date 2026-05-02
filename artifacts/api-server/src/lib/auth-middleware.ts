import type { Request, Response, NextFunction } from "express";

type AppSession = {
  userId?: number;
  role?: string;
  institutionId?: number | null;
};

function sess(req: Request): AppSession {
  return req.session as AppSession;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!sess(req).userId) {
    res.status(401).json({ error: "Unauthorized", message: "Please log in first" });
    return;
  }
  next();
}

export function requireInstitutionAccess(req: Request, res: Response, next: NextFunction): void {
  const s = sess(req);
  if (!s.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (s.role === "super_admin") { next(); return; }
  const raw = Array.isArray(req.params.institutionId) ? req.params.institutionId[0] : req.params.institutionId;
  const routeId = parseInt(raw, 10);
  if (isNaN(routeId) || s.institutionId !== routeId) {
    res.status(403).json({ error: "Forbidden", message: "You do not have access to this institution" });
    return;
  }
  next();
}

export function requireRoles(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const s = sess(req);
    if (!s.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
    if (!roles.includes(s.role ?? "")) {
      res.status(403).json({ error: "Forbidden", message: `Requires role: ${roles.join(" or ")}` });
      return;
    }
    next();
  };
}

export const requireAdminOrAbove = requireRoles(["admin", "super_admin"]);
export const requireTeacherOrAbove = requireRoles(["teacher", "admin", "super_admin"]);
export const requireHospitalStaff = requireRoles(["doctor", "nurse", "receptionist", "admin", "super_admin"]);

export function getSessionUser(req: Request): AppSession {
  return sess(req);
}
