"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChefHat,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { KitchenShell } from "@/components/kitchen-shell";
import { apiFetch, ApiError } from "@/lib/api/client";
import { useKitchenAuth } from "@/lib/auth/auth-context";
import { useToast } from "@/components/toast-provider";

type AccountRole = "student" | "faculty" | "kitchen" | "counter" | "admin";

interface AdminUser {
  id: string;
  institutional_id: string;
  name: string;
  email: string;
  role: AccountRole;
  department: string;
  is_active: boolean;
  created_at: string;
}

const ROLE_BADGES: Record<AccountRole, string> = {
  student: "bg-[#FAF6F0] text-[#0F0D0B]",
  faculty: "bg-[#FED7AA] text-[#0F0D0B]",
  kitchen: "bg-[#F97316] text-[#0F0D0B]",
  counter: "bg-[#F5E6D3] text-[#0F0D0B]",
  admin: "bg-[#FDE68A] text-[#0F0D0B]",
};

export default function AdminUsersPage() {
  const { user: currentStaff } = useKitchenAuth();
  const toast = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<AccountRole | "all">("all");

  // Add User/Staff Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [accountGroup, setAccountGroup] = useState<"user" | "staff">("staff");
  const [role, setRole] = useState<AccountRole>("kitchen");
  const [institutionalId, setInstitutionalId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = currentStaff?.role === "admin";

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const data = await apiFetch<AdminUser[]>("/api/v1/admin/users");
      setUsers(data);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to load users directory.",
        "Load Failed"
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    let active = true;
    if (!isAdmin) {
      return () => {
        active = false;
      };
    }

    apiFetch<AdminUser[]>("/api/v1/admin/users")
      .then((data) => {
        if (active) setUsers(data);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(
          err instanceof ApiError
            ? err.message
            : "Failed to load users directory.",
          "Load Failed"
        );
      });

    return () => {
      active = false;
    };
  }, [isAdmin, toast]);

  const handleGroupChange = (group: "user" | "staff") => {
    setAccountGroup(group);
    setRole(group === "user" ? "student" : "kitchen");
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await apiFetch<AdminUser>("/api/v1/admin/users", {
        method: "POST",
        body: JSON.stringify({
          institutional_id: institutionalId.trim(),
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          department: department.trim(),
        }),
      });
      setUsers((prev) => [created, ...prev]);
      setShowAddModal(false);
      setInstitutionalId("");
      setName("");
      setEmail("");
      setDepartment("");
      setPassword("password123");
      setShowPassword(false);
      toast.success(
        `Added ${created.name} (${created.institutional_id}) as ${created.role}.`,
        "Account Created"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Unable to create account.",
        "Creation Failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (target: AdminUser) => {
    try {
      const updated = await apiFetch<AdminUser>(
        `/api/v1/admin/users/${target.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ is_active: !target.is_active }),
        }
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      toast.info(
        `${updated.name} is now ${updated.is_active ? "Active" : "Inactive"}.`,
        "Status Updated"
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to update account status.",
        "Update Failed"
      );
    }
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchRole = roleFilter === "all" || u.role === roleFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.institutional_id.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q);
      return matchRole && matchSearch;
    });
  }, [users, roleFilter, search]);

  const userPortalCount = users.filter(
    (u) => u.role === "student" || u.role === "faculty"
  ).length;
  const staffCount = users.filter(
    (u) => u.role === "kitchen" || u.role === "counter" || u.role === "admin"
  ).length;

  return (
    <KitchenShell>
      {!isAdmin ? (
        <div className="rounded-[2rem] bg-[#1C1814] border border-[#F43F5E]/30 p-8 text-center space-y-3 max-w-lg mx-auto mt-8">
          <ShieldCheck className="w-10 h-10 text-[#FDA4AF] mx-auto" />
          <h2 className="font-display text-3xl font-bold text-[#FAF6F0]">
            Admin Access Required
          </h2>
          <p className="text-sm text-[#B8AFA6]">
            Only Canteen Administrators can view and provision Student, Faculty,
            Kitchen, Counter, and Admin accounts.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F97316]">
                <Users className="w-3.5 h-3.5" />
                Admin Directory &amp; Provisioning
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FAF6F0] mt-0.5">
                Users &amp; Staff Accounts
              </h2>
            </div>

            <div className="flex items-center gap-2.5 self-start">
              <button
                type="button"
                onClick={() => void fetchUsers()}
                className="w-11 h-11 rounded-full bg-[#1C1814] border border-[#FAF6F0]/15 flex items-center justify-center text-[#F97316] hover:bg-[#29221B] cursor-pointer"
                title="Refresh list"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                />
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="h-11 px-5 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-xs inline-flex items-center gap-2 hover:bg-[#FDE68A] cursor-pointer shadow-lg"
              >
                <UserPlus className="w-4 h-4" />
                Add User / Staff
              </button>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-[#FAF6F0] text-[#0F0D0B] p-5 shadow-lg">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A3412]">
                Campus Users (Student / Faculty)
              </p>
              <p className="font-display text-4xl font-bold mt-1">
                {userPortalCount}
              </p>
            </div>
            <div className="rounded-3xl bg-[#FDE68A] text-[#0F0D0B] p-5 shadow-lg">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#9A3412]">
                Operations Staff (Kitchen / Counter / Admin)
              </p>
              <p className="font-display text-4xl font-bold mt-1">
                {staffCount}
              </p>
            </div>
            <div className="rounded-3xl bg-[#1C1814] border border-[#FAF6F0]/10 p-5 shadow-lg">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F97316]">
                Active Accounts
              </p>
              <p className="font-display text-4xl font-bold text-[#FAF6F0] mt-1">
                {users.filter((u) => u.is_active).length}
                <span className="text-xl text-[#B8AFA6]">
                  {" "}
                  / {users.length}
                </span>
              </p>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2 rounded-full bg-[#1C1814] border border-[#FAF6F0]/12 px-4 h-11">
              <Search className="w-4 h-4 text-[#B8AFA6]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID, name, or email..."
                className="flex-1 bg-transparent text-sm text-[#FAF6F0] placeholder:text-[#78716C] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {(
                ["all", "student", "faculty", "kitchen", "counter", "admin"] as const
              ).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`shrink-0 h-11 px-4 rounded-full text-xs font-bold capitalize transition-colors cursor-pointer ${
                    roleFilter === r
                      ? "bg-[#FAF6F0] text-[#0F0D0B]"
                      : "bg-[#1C1814] text-[#D6CFC7] hover:bg-[#29221B]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Directory Table */}
          <div className="rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/10 p-5 overflow-x-auto shadow-lg">
            {loading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#B8AFA6]">
                <Loader2 className="w-4 h-4 animate-spin text-[#F97316]" />
                <span>Loading accounts...</span>
              </div>
            ) : filteredUsers.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#B8AFA6]">
                No matching accounts found.
              </p>
            ) : (
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[#FAF6F0]/10 text-[11px] uppercase tracking-wider text-[#B8AFA6]">
                    <th className="py-2.5 pr-3">Account</th>
                    <th className="py-2.5 px-3">Institutional ID</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Department / Station</th>
                    <th className="py-2.5 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FAF6F0]/8 text-sm">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#29221B]/50">
                      <td className="py-3.5 pr-3">
                        <p className="font-semibold text-[#FAF6F0]">{u.name}</p>
                        <p className="text-xs text-[#B8AFA6]">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-[#FDE68A]">
                        {u.institutional_id}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${ROLE_BADGES[u.role]}`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#D6CFC7]">
                        {u.department || "—"}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(u)}
                          disabled={u.id === currentStaff?.id}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                            u.is_active
                              ? "bg-[#F97316]/20 text-[#FDE68A] hover:bg-[#F43F5E]/20 hover:text-[#FDA4AF]"
                              : "bg-[#F43F5E]/20 text-[#FDA4AF] hover:bg-[#F97316]/20 hover:text-[#FDE68A]"
                          }`}
                        >
                          {u.is_active ? "Active" : "Inactive"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Add User / Staff Modal */}
          {showAddModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
              <form
                onSubmit={handleCreateAccount}
                className="w-full max-w-lg rounded-[2rem] bg-[#1C1814] border border-[#FAF6F0]/15 p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#FAF6F0]">
                      Add User or Staff Account
                    </h3>
                    <p className="text-xs text-[#B8AFA6]">
                      Provision campus diners or kitchen/counter personnel
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="w-9 h-9 rounded-full bg-[#120F0D] flex items-center justify-center text-[#FAF6F0] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#120F0D] border border-[#FAF6F0]/10">
                  <button
                    type="button"
                    onClick={() => handleGroupChange("user")}
                    className={`h-10 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      accountGroup === "user"
                        ? "bg-[#F97316] text-[#0F0D0B]"
                        : "text-[#B8AFA6] hover:text-[#FAF6F0]"
                    }`}
                  >
                    Campus User (Student / Faculty)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGroupChange("staff")}
                    className={`h-10 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                      accountGroup === "staff"
                        ? "bg-[#FDE68A] text-[#0F0D0B]"
                        : "text-[#B8AFA6] hover:text-[#FAF6F0]"
                    }`}
                  >
                    Staff (Kitchen / Counter / Admin)
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(accountGroup === "user"
                    ? [
                        { id: "student" as const, label: "Student", icon: GraduationCap },
                        { id: "faculty" as const, label: "Faculty", icon: UserCheck },
                      ]
                    : [
                        { id: "kitchen" as const, label: "Kitchen Staff", icon: ChefHat },
                        { id: "counter" as const, label: "Counter Person", icon: ShoppingBag },
                        { id: "admin" as const, label: "Admin", icon: ShieldCheck },
                      ]
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setRole(item.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          role === item.id
                            ? "bg-[#FAF6F0] text-[#0F0D0B]"
                            : "bg-[#120F0D] text-[#D6CFC7] hover:text-[#FAF6F0]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                      Institutional ID
                    </label>
                    <input
                      type="text"
                      value={institutionalId}
                      onChange={(e) => setInstitutionalId(e.target.value)}
                      placeholder={
                        role === "kitchen"
                          ? "KTN-CHEF-08"
                          : role === "counter"
                          ? "CNT-POS-03"
                          : "STU-2026-1044"
                      }
                      required
                      className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-3.5 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                      Department / Station
                    </label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder={
                        accountGroup === "staff"
                          ? "Counter B / Main Kitchen"
                          : "Computer Science"
                      }
                      className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-3.5 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-4 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Institutional Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@campus.edu"
                    required
                    className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 px-4 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#F97316]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#B8AFA6] mb-1">
                    Temporary Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full h-11 rounded-2xl bg-[#120F0D] border border-[#FAF6F0]/12 pl-4 pr-11 text-sm text-[#FAF6F0] focus:outline-none focus:border-[#F97316]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1.5 w-8 h-8 rounded-full flex items-center justify-center text-[#B8AFA6] hover:text-[#FDE68A] hover:bg-[#29221B] transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 rounded-full bg-[#FAF6F0] text-[#0F0D0B] font-bold text-sm hover:bg-[#FDE68A] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Create {role.toUpperCase()} Account</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </KitchenShell>
  );
}
