import { ShieldCheck, ShoppingBag, Store } from 'lucide-react';

export const ROLES = [
  {
    id: 'ADMIN',
    label: 'Admin',
    sub: 'Platform Control',
    icon: ShieldCheck,
  },
  {
    id: 'BUYER',
    label: 'Buyer',
    sub: 'Browse & Request',
    icon: ShoppingBag,
  },
  {
    id: 'SELLER',
    label: 'Seller',
    sub: 'List & Manage',
    icon: Store,
  },
];

export default function RoleSelector({ selectedRole, onSelectRole }) {
  return (
    <div className="role-selector" role="tablist" aria-label="Select user role">
      {ROLES.map((role) => {
        const Icon = role.icon;
        const isActive = selectedRole === role.id;

        return (
          <button
            key={role.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`role-tab ${isActive ? 'active' : ''}`}
            onClick={() => onSelectRole(role.id)}
          >
            {isActive && <span className="role-active-dot" aria-hidden="true" />}
            <span className="role-tab-icon">
              <Icon size={19} strokeWidth={2.2} />
            </span>
            <span className="role-tab-title">{role.label}</span>
            <span className="role-tab-sub">{role.sub}</span>
          </button>
        );
      })}
    </div>
  );
}
