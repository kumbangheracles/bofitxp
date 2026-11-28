import { Table } from "@/components/ui/table";
import Placeholder from "../Placeholder";
import { AppTable, Column } from "@/components/AppTable";
import { useUser } from "@/features/user/useUser";
import { useEffect, useState } from "react";
import { User } from "@/types/user.type";
import BmiBadge from "@/components/BmiBadge";
import { Modal } from "@/components/ui/modal";
import BmiClassificationCard from "@/components/BmiClassificationCard";
import { formatDate } from "@/helpers/format";
import AppSelect from "@/components/AppSelect";
import UserForm from "./userForm";
import { Button } from "@/components/ui/button";
type ModalState =
  | { type: "create" }
  | { type: "edit"; user: User }
  | { type: "delete"; user: User }
  | null;

const UserIndex = () => {
  const { listDataUser, createUser, updateUser, deleteUser } = useUser();
  const [isOpenBmiInfo, setIsOpenBmiInfo] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const closeModal = () => setModal(null);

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
      key: "isVerified",
      label: "Verified",
      render: (value) => (
        // <span
        //   className={`rounded-full px-2 py-1 text-xs font-medium ${
        //     value ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
        //   }`}
        // >
        //   {value ? "Verified" : "Unverified"}
        // </span>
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
    // {
    //   key: "avatarUrl",
    //   label: "Avatar URL",
    //   render: (value: any) => value ?? "-",
    // },
    {
      key: "xp",
      label: "XP",
      sortable: true,
    },
    {
      key: "gender",
      label: "Gender",
      sortable: true,
    },
    {
      key: "age",
      label: "Age",
      sortable: true,
    },
    {
      key: "body_weight",
      label: "Weight (kg)",
      sortable: true,
    },
    {
      key: "body_height",
      label: "Height (cm)",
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
    {
      key: "target_final",
      label: "Fitness Target",
      sortable: true,
    },

    {
      key: "aiQuestGenerateCount",
      label: "AI Quest Generate Count",
      sortable: true,
    },
    {
      key: "aiQuestGenerateLastDate",
      label: "Last AI Quest Generate",
      render: (value) => (value ? formatDate(value.toString()) : "-"),
    },
    {
      key: "createdAt",
      label: "Created At",
      sortable: true,
      render: (value) => (value ? formatDate(value.toString()) : "-"),
    },
    {
      key: "updatedAt",
      label: "Updated At",
      sortable: true,
      render: (value) => (value ? formatDate(value.toString()) : "-"),
    },
    {
      key: "id",
      label: "Actions",
      render: (_, row) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setModal({ type: "edit", user: row })}
          >
            Edit
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => setModal({ type: "delete", user: row })}
          >
            Hapus
          </Button>
        </div>
      ),
    },
  ];

  if (listDataUser.isPending) return <div>Loading...</div>;
  if (listDataUser.isError)
    return <div>Error: {listDataUser.error.message}</div>;
  return (
    <div>
      <div className="flex items-center justify-between">
        <Placeholder title="Users" />
        <Button onClick={() => setModal({ type: "create" })}>
          + Tambah User
        </Button>
      </div>
      <AppTable className="pt-4" data={listDataUser.data} columns={columns} />
      <Modal
        open={isOpenBmiInfo}
        onOpenChange={() => setIsOpenBmiInfo(false)}
        title={"BMI Classification"}
      >
        <BmiClassificationCard />
      </Modal>

      <Modal
        open={modal?.type === "create" || modal?.type === "edit"}
        onOpenChange={(open) => !open && closeModal()}
        title={modal?.type === "edit" ? "Edit User" : "Tambah User"}
      >
        {(modal?.type === "create" || modal?.type === "edit") && (
          <UserForm
            key={modal.type === "edit" ? modal.user.id : "create"} // reset state tiap buka
            mode={modal.type}
            initialData={modal.type === "edit" ? modal.user : undefined}
            isLoading={createUser.isPending || updateUser.isPending}
            onCancel={closeModal}
            onSubmit={(values) =>
              modal.type === "create"
                ? createUser.mutate(values, { onSuccess: closeModal })
                : updateUser.mutate(
                    { id: modal.user.id, payload: values },
                    { onSuccess: closeModal },
                  )
            }
          />
        )}
      </Modal>

      {/* Konfirmasi delete */}
      <Modal
        open={modal?.type === "delete"}
        onOpenChange={(open) => !open && closeModal()}
        title="Hapus User"
      >
        {modal?.type === "delete" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Yakin mau hapus <b>{modal.user.fullName}</b>? Aksi ini nggak bisa
              dibatalin.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={closeModal}>
                Batal
              </Button>
              <Button
                variant="destructive"
                disabled={deleteUser.isPending}
                onClick={() =>
                  deleteUser.mutate(modal.user.id, { onSuccess: closeModal })
                }
              >
                {deleteUser.isPending ? "Menghapus..." : "Hapus"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default UserIndex;
