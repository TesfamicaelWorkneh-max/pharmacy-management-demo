
"use client";

import AppDialog from "@/components/ui/AppDialog";

export default function EmployeeModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}) {
  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      maxWidth={maxWidth}
    >
      {children}
    </AppDialog>
  );
}
