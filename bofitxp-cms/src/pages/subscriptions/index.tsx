import { useState } from "react";
import { Edit, EllipsisVertical, Trash } from "lucide-react";
import AppDropdownMenu from "@/components/AppDropdownMenu";
import AppInput from "@/components/AppInput";
import AppSelect from "@/components/AppSelect";
import { AppTable, Column } from "@/components/AppTable";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Modal } from "@/components/ui/modal";
import { useSubscription } from "@/features/subscription/useSubscription";
import { formatDate } from "@/helpers/format";
import { useDebounce } from "@/hooks/useDebounce";
import {
  Subscription,
  SubscriptionSource,
} from "@/types/subscription.type";
import SubscriptionForm from "./subscriptionForm";
import Placeholder from "../Placeholder";

type ModalState = "create" | "edit" | "delete" | null;

const sourceLabel: Record<SubscriptionSource, string> = {
  ADMIN_GRANT: "Admin Grant",
  GOOGLE_PLAY: "Google Play",
  APP_STORE: "App Store",
};

const getStatusBadge = (record: Subscription) => {
  const now = Date.now();
  const starts = new Date(record.startsAt).getTime();
  const expires = new Date(record.expiresAt).getTime();

  if (starts > now) {
    return {
      label: "Terjadwal",
      className:
        "inline-flex rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700",
    };
  }
  if (expires > now) {
    return {
      label: "Aktif",
      className:
        "inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700",
    };
  }
  return {
    label: "Kedaluwarsa",
    className:
      "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground",
  };
};

const SubscribedUserIndex = () => {
  const [modal, setModal] = useState<ModalState>(null);
  const [selectedSubscription, setSelectedSubscription] =
    useState<Subscription | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  const search = useDebounce(searchInput, 400);
  const status =
    statusFilter === "active" || statusFilter === "expired"
      ? statusFilter
      : undefined;
  const source =
    sourceFilter === "ADMIN_GRANT" ||
    sourceFilter === "GOOGLE_PLAY" ||
    sourceFilter === "APP_STORE"
      ? (sourceFilter as SubscriptionSource)
      : undefined;

  const {
    listDataSubscription,
    createSubscription,
    updateSubscription,
    deleteSubscription,
  } = useSubscription({
    page,
    limit,
    search,
    status,
    source,
  });

  const closeModal = () => {
    setModal(null);
    setSelectedSubscription(null);
  };

  const openModal = (nextModal: ModalState, item: Subscription | null = null) => {
    setSelectedSubscription(item);
    setModal(nextModal);
  };

  const columns: Column<Subscription>[] = [
    {
      key: "user",
      label: "User",
      render: (_: unknown, record: Subscription) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {record.user?.fullName ?? record.userId}
          </span>
          {record.user?.username && (
            <span className="text-muted-foreground text-xs">
              @{record.user.username}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "email",
      label: "Email",
      render: (_: unknown, record: Subscription) =>
        record.user?.email ?? "-",
    },
    {
      key: "source",
      label: "Sumber",
      render: (value) => (
        <span className="bg-primary/10 text-primary inline-flex rounded-full px-2.5 py-1 text-xs font-medium">
          {sourceLabel[value as SubscriptionSource] ?? String(value)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (_: unknown, record: Subscription) => {
        const badge = getStatusBadge(record);
        return <span className={badge.className}>{badge.label}</span>;
      },
    },
    {
      key: "startsAt",
      label: "Mulai",
      render: (value) => (value ? formatDate(value.toString()) : "-"),
    },
    {
      key: "expiresAt",
      label: "Berakhir",
      render: (value) => (value ? formatDate(value.toString()) : "-"),
    },
    {
      key: "action",
      label: "Action",
      className: "text-center",
      render: (_: unknown, record: Subscription) => (
        <AppDropdownMenu
          openDisplay={<EllipsisVertical />}
          menuItem={
            <div className="flex flex-col gap-2 p-2">
              <DropdownMenuItem
                onClick={() => openModal("edit", record)}
                className="hover:bg-muted! flex cursor-pointer items-center justify-between p-2"
              >
                <span>Ubah</span>
                <Edit />
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => openModal("delete", record)}
                className="hover:bg-error/10! flex cursor-pointer items-center justify-between p-2"
              >
                <span className="text-destructive">Hapus</span>
                <Trash className="text-destructive" />
              </DropdownMenuItem>
            </div>
          }
        />
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <Placeholder title="Subscribed User" />
        <Button onClick={() => openModal("create")}>
          + Tambah Subscription
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <AppInput
          className="sm:max-w-sm"
          placeholder="Cari nama / username / email..."
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setPage(1);
          }}
        />
        <AppSelect
          triggerClassName="sm:w-44"
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
          options={[
            { label: "Semua status", value: "all" },
            { label: "Aktif", value: "active" },
            { label: "Kedaluwarsa", value: "expired" },
          ]}
        />
        <AppSelect
          triggerClassName="sm:w-44"
          value={sourceFilter}
          onValueChange={(value) => {
            setSourceFilter(value);
            setPage(1);
          }}
          options={[
            { label: "Semua sumber", value: "all" },
            { label: "Admin Grant", value: "ADMIN_GRANT" },
            { label: "Google Play", value: "GOOGLE_PLAY" },
            { label: "App Store", value: "APP_STORE" },
          ]}
        />
      </div>

      <AppTable
        className="pt-4"
        data={listDataSubscription.data?.data ?? []}
        columns={columns}
        pagination={listDataSubscription.data?.pagination}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
        loading={listDataSubscription.isLoading}
        emptyMessage="Belum ada user yang subscribe."
        mobileColumns={["user", "status", "action"]}
      />

      <Modal
        open={modal !== null}
        onOpenChange={(open) => !open && closeModal()}
        title={
          modal === "create"
            ? "Buat Subscription"
            : modal === "edit"
              ? "Ubah Subscription"
              : "Hapus Subscription"
        }
      >
        {(modal === "create" || modal === "edit") && (
          <SubscriptionForm
            key={modal === "edit" ? selectedSubscription?.id : "create"}
            mode={modal}
            initialData={
              modal === "edit" ? (selectedSubscription as Subscription) : undefined
            }
            isLoading={createSubscription.isPending || updateSubscription.isPending}
            onCancel={closeModal}
            onSubmit={(values) =>
              modal === "create"
                ? createSubscription.mutate(values, { onSuccess: closeModal })
                : updateSubscription.mutate(
                    { id: selectedSubscription?.id as string, payload: values },
                    { onSuccess: closeModal },
                  )
            }
          />
        )}

        {modal === "delete" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Yakin mau hapus data subscription milik{" "}
              <b>{selectedSubscription?.user?.fullName ?? selectedSubscription?.userId}</b>{" "}
              (sumber {sourceLabel[selectedSubscription?.source ?? "ADMIN_GRANT"]})?
              Aksi ini nggak bisa dibatalin.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={closeModal}>
                Batal
              </Button>
              <Button
                variant="destructive"
                disabled={deleteSubscription.isPending}
                onClick={() =>
                  deleteSubscription.mutate(selectedSubscription?.id as string, {
                    onSuccess: closeModal,
                  })
                }
              >
                {deleteSubscription.isPending ? "Menghapus..." : "Hapus"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SubscribedUserIndex;
