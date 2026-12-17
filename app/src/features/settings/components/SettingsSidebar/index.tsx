import React from "react";
import PATHS from "config/constants/sub/paths";
import SettingsIcon from "assets/icons/settings.svg?react";
import SessionIcon from "assets/icons/session.svg?react";
import { SecondarySidebar } from "componentsV2/SecondarySidebar";
import { useResetSecondarySidebarCollapse } from "views/containers/common/hooks/useResetSecondarySidebarCollapse";

const settingsSidebarItems = [
  {
    title: "Global settings",
    path: PATHS.SETTINGS.GLOBAL_SETTINGS.ABSOLUTE,
    icon: <SettingsIcon />,
  },
  {
    title: "SessionBook",
    path: PATHS.SETTINGS.SESSION_BOOK.ABSOLUTE,
    icon: <SessionIcon />,
  },
];

export const SettingsSidebar: React.FC = () => {
  useResetSecondarySidebarCollapse();

  return <SecondarySidebar items={settingsSidebarItems} />;
};
