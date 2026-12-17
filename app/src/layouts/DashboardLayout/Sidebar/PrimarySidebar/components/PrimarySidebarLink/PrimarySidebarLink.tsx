import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { PrimarySidebarItem } from "../../../type";

export const PrimarySidebarLink: React.FC<PrimarySidebarItem> = ({
  title,
  path,
  icon,
  activeColor = "var(--requestly-color-primary)",
  disabled,
  activePathPrefix,
}) => {
  const { pathname } = useLocation();
  const isActiveByPrefix = activePathPrefix
    ? pathname === activePathPrefix || pathname.startsWith(`${activePathPrefix}/`)
    : false;

  return (
    <NavLink
      to={path}
      className={({ isActive }) =>
        `primary-sidebar-link ${isActive || isActiveByPrefix ? "primary-sidebar-active-link" : ""}`
      }
      aria-disabled={disabled || undefined}
      onClick={disabled ? (e) => e.preventDefault() : undefined}
      style={({ isActive }) => {
        const active = isActive || isActiveByPrefix;
        return {
          borderLeftColor: active ? activeColor : undefined,
          pointerEvents: disabled ? "none" : undefined,
        };
      }}
    >
      {icon}
      <span className="link-title">{title}</span>
    </NavLink>
  );
};
