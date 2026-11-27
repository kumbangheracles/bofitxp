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

const UserIndex = () => {
  const { listDataUser } = useUser();
  const [isOpenBmiInfo, setIsOpenBmiInfo] = useState<boolean>(false);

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
  ];

  if (listDataUser.isPending) return <div>Loading...</div>;
  if (listDataUser.isError)
    return <div>Error: {listDataUser.error.message}</div>;
  return (
    <div>
      <Placeholder title="Users" />
      <AppTable className="pt-4" data={listDataUser.data} columns={columns} />
      <Modal
        open={isOpenBmiInfo}
        onOpenChange={() => setIsOpenBmiInfo(false)}
        title={"BMI Classification"}
      >
        <BmiClassificationCard />
      </Modal>
    </div>
  );
};

export default UserIndex;
