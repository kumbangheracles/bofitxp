import { Table } from "@/components/ui/table";
import Placeholder from "../Placeholder";
import { AppTable, Column } from "@/components/AppTable";
import { useUser } from "@/features/user/useUser";
import { useEffect, useState } from "react";
import { User, PushTestPayload } from "@/types/user.type";
import BmiBadge from "@/components/BmiBadge";
import { Modal } from "@/components/ui/modal";
import BmiClassificationCard from "@/components/BmiClassificationCard";
import { formatDate } from "@/helpers/format";
import AppSelect from "@/components/AppSelect";
import UserForm from "./userForm";
import { Button } from "@/components/ui/button";
import {
  Edit,
  EllipsisVertical,
  Eye,
  MoreHorizontalIcon,
  MoreVertical,
  Trash,
} from "lucide-react";
import AppDropdownMenu from "@/components/AppDropdownMenu";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { router } from "@/router";
import { cn } from "cn";
import AppInput from "@/components/AppInput";
import usePushTest from "@/hooks/usePushTest";
import { Spinner } from "@/components/ui/spinner";
import { useDebounce } from "@/hooks/useDebounce";
type ModalState = "create" | "edit" | "delete" | "detail" | null;

const UserIndex = () => {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [isOpenBmiInfo, setIsOpenBmiInfo] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState<string>("");
  const search = useDebounce(searchInput, 400);

  const [isOpenGrant, setIsOpenGrant] = useState(false);
  const [grantDays, setGrantDays] = useState(30);

  const {
    listDataUser,
    createUser,
    updateUser,
    deleteUser,
    grantSubscription,
    revokeSubscription,
  } = useUser({
    page,
    limit,
    search,
  });

  const {
    handlePushTest,
    loading: loadingPushTest,
    pushPayload,
    setPushPayload,
    nudgeCode,
    setNudgeCode,
    loadingNudge,
    handleTriggerNudge,
  } = usePushTest();

  useEffect(() => {
    setPushPayload({
      ...pushPayload,
      userId: selectedUserId as string,
    });
  }, [selectedUserId]);

  const closeModal = () => setModal(null);

  const handleOpenModal = (id: string, modalType: ModalState) => {
    if (!id || modalType === null) {
      return;
    }

    setSelectedUserId(id as string);

    setModal(modalType);
  };

  useEffect(() => {
    const findOneUser = listDataUser?.data?.data?.find(
      (item: User) => item.id === selectedUserId,
    );
    setSelectedUser(findOneUser as User);

    console.log("FinOneUser: ", findOneUser);
  }, [selectedUserId]);

  const formatDate = (value: string | null | undefined) =>
    value
      ? new Date(value).toLocaleString("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "-";

  const orDash = (value: unknown) =>
    value === null || value === undefined || value === "" ? "-" : String(value);
  console.log("data user: ", listDataUser.data);
  const columns: Column<User>[] = [
    {
      key: "fullName",
      label: "Full Name",
      sortable: true,
    },
    {
      key: "username",
      label: "Username",
      sortable: true,
    },
    {
      key: "email",
      label: "Email",
      sortable: true,
    },
    {
      key: "isOnline",
      label: "Status",
      render: (_: unknown, record: User) => {
        const online = Boolean(record.isOnline);
        return (
          <div className="flex flex-col">
            <span
              className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
                online ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-green-500" : "bg-gray-400"}`} />
              {online ? "Online" : "Offline"}
            </span>
            <span className="text-muted-foreground mt-1 text-[11px]">
              {record.lastSeenAt ? formatDate(record.lastSeenAt) : "-"}
            </span>
          </div>
        );
      },
    },
    {
      key: "deviceInfo",
      label: "Device",
      render: (_: unknown, record: User) => {
        const d = record.deviceInfo;
        if (!d) return <span className="text-muted-foreground">-</span>;
        const name = d.deviceName || d.deviceModel || d.deviceId;
        const os = [d.deviceOS, d.deviceOSVersion].filter(Boolean).join(" ");
        return (
          <div className="flex max-w-45 flex-col">
            <span className="truncate text-sm font-medium">{name}</span>
            <span className="text-muted-foreground truncate text-xs">
              {[d.deviceBrand, os].filter(Boolean).join(" · ") || d.deviceType || "-"}
            </span>
          </div>
        );
      },
    },

    {
      key: "isVerified",
      label: "Verified",
      render: (value) => (
        <div>
          <AppSelect
            defaultValue={value === true ? "true" : "false"}
            placeholder=""
            tone={value === true ? "success" : "warning"}
            options={[
              { label: "Verified", value: "true" },
              { label: "Unverifed", value: "false" },
            ]}
          />
        </div>
      ),
    },
    {
      key: "level",
      label: "Level",
      sortable: true,
    },
    {
      key: "streak",
      label: "Streak",
      sortable: true,
    },
    {
      key: "xp",
      label: "XP",
      sortable: true,
    },
    {
      key: "body_mass_index",
      label: "BMI",
      sortable: true,
      render: (value) => (
        <BmiBadge value={value} onClick={() => setIsOpenBmiInfo(true)} />
      ),
    },
    {
      key: "role",
      label: "Role",
      sortable: true,
    },
    // {
    //   key: "target_final",
    //   label: "Fitness Target",
    //   sortable: true,
    // },

    // {
    //   key: "aiQuestGenerateCount",
    //   label: "AI Quest Generate Count",
    //   sortable: true,
    // },
    // {
    //   key: "aiQuestGenerateLastDate",
    //   label: "Last AI Quest Generate",
    //   render: (value) => (value ? formatDate(value.toString()) : "-"),
    // },
    // {
    //   key: "createdAt",
    //   label: "Created At",
    //   sortable: true,
    //   render: (value) => (value ? formatDate(value.toString()) : "-"),
    // },
    // {
    //   key: "updatedAt",
    //   label: "Updated At",
    //   sortable: true,
    //   render: (value) => (value ? formatDate(value.toString()) : "-"),
    // },
    {
      key: "action",
      label: "Action",
      className: "text-center",
      render: (_: any, record: User) => {
        return (
          <AppDropdownMenu
            openDisplay={<EllipsisVertical />}
            menuItem={
              <>
                <div className="flex flex-col gap-2 p-2">
                  {/* Detail */}
                  <DropdownMenuItem
                    onClick={() => handleOpenModal(record?.id, "detail")}
                    className={cn(
                      "group hover:bg-muted! flex cursor-pointer items-center justify-between p-2",
                    )}
                  >
                    <p
                      className={cn(
                        "text-foreground! group-hover:text-chart-1!",
                      )}
                    >
                      Detail
                    </p>
                    <Eye
                      className={cn(
                        "text-muted-foreground! group-hover:text-chart-1!",
                      )}
                    />
                  </DropdownMenuItem>

                  {/* Ubah */}
                  <DropdownMenuItem
                    onClick={() => handleOpenModal(record?.id, "edit")}
                    className={cn(
                      "group hover:bg-muted! flex cursor-pointer items-center justify-between p-2",
                    )}
                  >
                    <p
                      className={cn(
                        "text-foreground! group-hover:text-chart-2!",
                      )}
                    >
                      Ubah
                    </p>
                    <Edit
                      className={cn(
                        "text-muted-foreground! group-hover:text-chart-2!",
                      )}
                    />
                  </DropdownMenuItem>

                  {/* Hapus */}
                  <DropdownMenuItem
                    onClick={() => handleOpenModal(record?.id, "delete")}
                    className={cn(
                      "group hover:bg-error/10! flex cursor-pointer items-center justify-between p-2 transition-all",
                    )}
                  >
                    <p
                      className={cn("text-foreground! group-hover:text-error!")}
                    >
                      Hapus
                    </p>
                    <Trash
                      className={cn(
                        "text-muted-foreground! group-hover:text-error!",
                      )}
                    />
                  </DropdownMenuItem>
                </div>
              </>
            }
          />
        );
      },
    },
  ];

  console.log("Error List Data: ", listDataUser.error);

  if (listDataUser.isPending) return <div>Loading...</div>;
  if (listDataUser.isError)
    return <div>Error: {listDataUser.error.message}</div>;

  return (
    <div>
      <div className="flex items-center justify-between">
        <Placeholder title="Users" />
        <Button onClick={() => setModal("create")}>+ Tambah User</Button>
      </div>
      <AppInput
        placeholder="Cari nama lengkap / username / email..."
        value={searchInput}
        onChange={(e) => {
          setSearchInput(e.target.value);
          setPage(1);
        }}
      />

      <AppTable
        className="pt-4"
        data={listDataUser.data?.data ?? []}
        pagination={listDataUser.data?.pagination}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
        columns={columns}
        loading={listDataUser.isLoading}
      />
      <Modal
        open={isOpenBmiInfo}
        onOpenChange={() => setIsOpenBmiInfo(false)}
        title={"BMI Classification"}
      >
        <BmiClassificationCard />
      </Modal>

      <Modal
        open={modal !== null}
        onOpenChange={(open) => !open && closeModal()}
        title={
          modal === "create"
            ? "Create new user"
            : modal === "edit"
              ? "Edit User"
              : modal === "delete"
                ? "Delete User"
                : modal === "detail"
                  ? "Detail User"
                  : "No Content"
        }
        size="lg"
        className={`${cn(modal === "detail" && "min-w-300!")}`}
      >
        {(modal === "create" || modal === "edit") && (
          <UserForm
            key={modal === "edit" ? selectedUser?.id : "create"} // reset state tiap buka
            mode={modal}
            initialData={modal === "edit" ? (selectedUser as User) : undefined}
            isLoading={createUser.isPending || updateUser.isPending}
            onCancel={closeModal}
            onSubmit={(values) =>
              modal === "create"
                ? createUser.mutate(values, { onSuccess: closeModal })
                : updateUser.mutate(
                    { id: selectedUser?.id as string, payload: values },
                    { onSuccess: closeModal },
                  )
            }
          />
        )}

        {modal === "delete" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Yakin mau hapus <b>{selectedUser?.fullName}</b>? Aksi ini nggak
              bisa dibatalin.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={closeModal}>
                Batal
              </Button>
              <Button
                variant="destructive"
                disabled={deleteUser.isPending}
                onClick={() =>
                  deleteUser.mutate(selectedUser?.id as string, {
                    onSuccess: closeModal,
                  })
                }
              >
                {deleteUser.isPending ? "Menghapus..." : "Hapus"}
              </Button>
            </div>
          </div>
        )}

        {modal === "detail" && (
          <div className="flex flex-col gap-5">
            {/* Header */}
            <div className="flex items-center gap-4">
              {selectedUser?.avatarUrl ? (
                <img
                  src={selectedUser?.avatarUrl}
                  alt={selectedUser?.fullName}
                  className="h-16 w-16 rounded-full border object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border bg-muted text-xl font-semibold">
                  {selectedUser?.fullName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <p className="text-lg font-semibold leading-tight">
                  {selectedUser?.fullName}
                </p>
                <p className="text-sm text-muted-foreground">
                  @{selectedUser?.username}
                </p>
                <div className="flex gap-2 text-xs">
                  <span className="rounded-full bg-muted px-2 py-0.5">
                    {selectedUser?.role}
                  </span>
                  <span className="rounded-full bg-muted px-2 py-0.5">
                    {selectedUser?.isVerified ? "Verified" : "Unverified"}
                  </span>
                </div>
              </div>
            </div>

            <div className="mx-auto grid max-h-full w-full max-w-6xl grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] gap-5 overflow-y-auto pr-1">
              {[
                {
                  title: "Akun",
                  rows: [
                    ["ID", selectedUser?.id],
                    ["Email", selectedUser?.email],
                    ["Username", selectedUser?.username],
                    ["Role", selectedUser?.role],
                    ["Verified", selectedUser?.isVerified ? "Ya" : "Belum"],
                    ["Status", selectedUser?.isOnline ? "Online" : "Offline"],
                    ["Terakhir Aktif", formatDate(selectedUser?.lastSeenAt)],
                    ["Activation Code", selectedUser?.activationCode],
                    ["Expire At", formatDate(selectedUser?.expireAt)],
                    ["OTP Code", selectedUser?.otpConfirmationCode],
                    [
                      "OTP Expire At",
                      formatDate(selectedUser?.otpConfirmationExpireAt),
                    ],
                  ],
                },
                {
                  title: "Profil & Kesehatan",
                  rows: [
                    ["Gender", selectedUser?.gender],
                    ["Umur", `${selectedUser?.age} tahun`],
                    ["Berat Badan", `${selectedUser?.body_weight} kg`],
                    ["Tinggi Badan", `${selectedUser?.body_height} cm`],
                    ["BMI", selectedUser?.body_mass_index],
                    ["Target Final", selectedUser?.target_final],
                  ],
                },
                {
                  title: "Progres",
                  rows: [
                    ["Level", selectedUser?.level],
                    ["XP", selectedUser?.xp.toLocaleString("id-ID")],
                    ["Streak", `${selectedUser?.streak} hari`],
                    ["AI Quest Generate", selectedUser?.aiQuestGenerateCount],
                    [
                      "AI Quest Terakhir",
                      formatDate(selectedUser?.aiQuestGenerateLastDate),
                    ],
                  ],
                },
                {
                  title: "Perangkat",
                  rows: [
                    ["Device ID", selectedUser?.deviceInfo?.deviceId],
                    ["Nama", selectedUser?.deviceInfo?.deviceName],
                    ["Brand", selectedUser?.deviceInfo?.deviceBrand],
                    ["Model", selectedUser?.deviceInfo?.deviceModel],
                    ["Tipe", selectedUser?.deviceInfo?.deviceType],
                    [
                      "OS",
                      selectedUser?.deviceInfo?.deviceOS
                        ? `${selectedUser?.deviceInfo.deviceOS} ${selectedUser?.deviceInfo.deviceOSVersion ?? ""}`.trim()
                        : null,
                    ],
                    ["App Version", selectedUser?.deviceInfo?.appVersion],
                    ["Build Number", selectedUser?.deviceInfo?.buildNumber],
                  ],
                },
                {
                  title: "Waktu",
                  rows: [
                    ["Dibuat", formatDate(selectedUser?.createdAt)],
                    ["Diperbarui", formatDate(selectedUser?.updatedAt)],
                  ],
                },
              ].map((section) => (
                <section
                  key={section.title}
                  className="flex min-w-0 flex-col gap-2"
                >
                  <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                    {section.title}
                  </h3>
                  <dl className="divide-y rounded-lg border">
                    {section.rows.map(([label, value]) => (
                      <div
                        key={label as string}
                        className="grid grid-cols-3 gap-2 px-3 py-2 text-sm"
                      >
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="col-span-2 font-medium break-all">
                          {orDash(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>

            {/* Subscription */}
            <section className="flex min-w-0 flex-col gap-2">
              <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                Subscription
              </h3>
              <dl className="divide-y rounded-lg border">
                <div className="grid grid-cols-3 gap-2 px-3 py-2 text-sm">
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="col-span-2 font-medium break-all">
                    {selectedUser?.expireAt &&
                    new Date(selectedUser.expireAt) > new Date()
                      ? (
                          <span className="flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                            Pro (aktif hingga{" "}
                            {new Date(selectedUser.expireAt).toLocaleDateString(
                              "id-ID",
                            )})
                          </span>
                        )
                      : (
                          <span className="text-muted-foreground">
                            Free (tidak ada subs aktif)
                          </span>
                        )}
                  </dd>
                </div>
                <div className="grid grid-cols-3 gap-2 px-3 py-2 text-sm">
                  <dt className="text-muted-foreground">Expired At</dt>
                  <dd className="col-span-2 font-medium break-all">
                    {orDash(selectedUser?.expireAt)}
                  </dd>
                </div>
                <div className="grid grid-cols-3 gap-2 px-3 py-2 text-sm">
                  <dt className="text-muted-foreground"></dt>
                  <dd className="col-span-2 flex gap-2">
                    {selectedUser?.expireAt &&
                    new Date(selectedUser.expireAt) > new Date() ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={revokeSubscription.isPending}
                        onClick={() => {
                          revokeSubscription.mutate(selectedUser?.id as string);
                        }}
                      >
                        {revokeSubscription.isPending
                          ? "Mencabut…"
                          : "Cabut Pro"}
                      </Button>
                    ) : (
                      <Button
                        variant="default"
                        size="sm"
                        disabled={grantSubscription.isPending}
                        onClick={() => {
                          setGrantDays(30);
                          setIsOpenGrant(true);
                        }}
                      >
                        {grantSubscription.isPending
                          ? "Granting…"
                          : "Grant Pro"}
                      </Button>
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            <div className="flex justify-end">
              <Button variant="outline" onClick={closeModal}>
                Tutup
              </Button>
            </div>

            <hr />
            <div className="mt-2 flex items-center flex-col gap-3">
              <h4 className="text-sm font-semibold">Test coach bubble (nudge in-app)</h4>
              <p className="text-muted-foreground text-xs text-center max-w-md">
                Buat nudge in-app untuk user ini. Buka app (foreground) di screen Home/Quests/Exercise/Account, tunggu ~6 detik idle, bubble muncul.
              </p>
              <div className="flex flex-col w-auto gap-4">
                <AppSelect
                  label="Nudge code"
                  value={nudgeCode}
                  onValueChange={(v) => setNudgeCode(v)}
                  options={[
                    { value: "STREAK_AT_RISK", label: "STREAK_AT_RISK (streak berisiko)" },
                    { value: "streak_almost", label: "streak_almost (milestone dekat)" },
                    { value: "QUEST_PENDING", label: "QUEST_PENDING (quest pending)" },
                    { value: "INACTIVE_N_DAYS", label: "INACTIVE_N_DAYS (inactive)" },
                    { value: "COMEBACK", label: "COMEBACK" },
                    { value: "level_close", label: "level_close (hampir level up)" },
                    { value: "workout_done", label: "workout_done (cheer)" },
                    { value: "NEW_PR_CELEBRATE", label: "NEW_PR_CELEBRATE" },
                    { value: "WEEKLY_SUMMARY_READY", label: "WEEKLY_SUMMARY_READY" },
                    { value: "VOLUME_DROP", label: "VOLUME_DROP" },
                  ]}
                />
                <Button
                  disabled={loadingNudge || !selectedUser?.id}
                  onClick={() => handleTriggerNudge(selectedUser?.id as string, nudgeCode)}
                >
                  {loadingNudge ? <Spinner /> : "Trigger Nudge Bubble"}
                </Button>
              </div>
            </div>

            <hr />
            <div className="mt-2 flex items-center flex-col gap-3">
              <h4 className="text-sm font-semibold">Test push</h4>
              <div className="flex flex-col w-auto gap-4">
                <AppInput
                  label="Title"
                  onChange={(e) =>
                    setPushPayload({
                      ...pushPayload,
                      title: e.target.value,
                    })
                  }
                />
                <AppInput
                  label="Body"
                  onChange={(e) =>
                    setPushPayload({
                      ...pushPayload,
                      body: e.target.value,
                    })
                  }
                />

                <AppSelect
                  label="channel ID"
                  value={pushPayload.channelId}
                  onValueChange={(v) =>
                    setPushPayload({ ...pushPayload, channelId: v as PushTestPayload["channelId"] })
                  }
                  options={[
                    { value: "coach", label: "Coach" },
                    { value: "streak", label: "Streak" },
                    { value: "quests", label: "Quests" },
                    { value: "summary", label: "Summary" },
                  ]}
                />
                <AppSelect
                  label="Deep Link"
                  value={pushPayload.deepLink}
                  onValueChange={(v) => setPushPayload({ ...pushPayload, deepLink: v })}
                  options={[
                    { label: "home", value: "/private/(tabs)/home" },
                    { label: "quests", value: "/private/(tabs)/quests" },
                    { label: "exercise", value: "/private/(tabs)/exercise" },
                    { label: "account", value: "/private/(tabs)/account" },
                  ]}
                />

                <Button
                  disabled={loadingPushTest}
                  onClick={() => handlePushTest(pushPayload)}
                >
                  {loadingPushTest ? <Spinner /> : "Submit Push Test"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Dialog Grant Pro */}
      <Modal
        open={isOpenGrant}
        onOpenChange={(open) => {
          setIsOpenGrant(open);
          if (!open) setGrantDays(30);
        }}
        title="Grant Pro Plan"
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            Berikan akses Pro untuk{" "}
            <b>{selectedUser?.fullName}</b> selama {grantDays} hari.
          </p>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Hari</span>
            <AppInput
              type="number"
              value={grantDays}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isInteger(v) && v >= 1 && v <= 365)
                  setGrantDays(v);
              }}
              className="w-20"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsOpenGrant(false)}>
              Batal
            </Button>
            <Button
              variant="default"
              disabled={grantSubscription.isPending}
              onClick={() => {
                grantSubscription.mutate(
                  { id: selectedUser?.id as string, days: grantDays },
                  { onSuccess: () => setIsOpenGrant(false) },
                );
              }}
            >
              {grantSubscription.isPending ? "Granting…" : "Grant"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Konfirmasi delete */}
      {/* <Modal
        open={modal === "delete"}
        onOpenChange={(open) => !open && closeModal()}
        title="Hapus User"
      ></Modal> */}
    </div>
  );
};

export default UserIndex;
