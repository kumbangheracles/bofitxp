import { useState } from "react";
import { Edit, EllipsisVertical, Trash } from "lucide-react";
import AppDropdownMenu from "@/components/AppDropdownMenu";
import AppInput from "@/components/AppInput";
import AppSelect from "@/components/AppSelect";
import { AppTable, Column } from "@/components/AppTable";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Modal } from "@/components/ui/modal";
import { useFaq } from "@/features/faq/useFaq";
import { formatDate } from "@/helpers/format";
import { useDebounce } from "@/hooks/useDebounce";
import { Faq } from "@/types/faq.type";
import FaqForm from "./faqForm";
import Placeholder from "../Placeholder";

type ModalState = "create" | "edit" | "delete" | null;

const FaqIndex = () => {
  const [modal, setModal] = useState<ModalState>(null);
  const [selectedFaq, setSelectedFaq] = useState<Faq | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const search = useDebounce(searchInput, 400);
  const status =
    statusFilter === "true" ? true : statusFilter === "false" ? false : undefined;

  const {
    listDataFaq,
    createFaq,
    updateFaq,
    deleteFaq,
    toggleStatus,
  } = useFaq({
    page,
    limit,
    search,
    status,
  });

  const closeModal = () => {
    setModal(null);
    setSelectedFaq(null);
  };

  const openModal = (nextModal: ModalState, faq: Faq | null = null) => {
    setSelectedFaq(faq);
    setModal(nextModal);
  };

  const columns: Column<Faq>[] = [
    {
      key: "question",
      label: "Pertanyaan",
      sortable: true,
    },
    {
      key: "answer",
      label: "Jawaban",
      render: (value) => {
        const text = String(value ?? "");
        return (
          <span className="line-clamp-2 max-w-md break-words" title={text}>
            {text}
          </span>
        );
      },
    },
    {
      key: "status",
      label: "Status",
      render: (value) => (
        <span
          className={
            value === true
              ? "inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700"
              : "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
          }
        >
          {value === true ? "Aktif" : "Nonaktif"}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: "Dibuat",
      render: (value) => (value ? formatDate(value.toString()) : "-"),
    },
    {
      key: "action",
      label: "Action",
      className: "text-center",
      render: (_: unknown, record: Faq) => (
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
                onClick={() =>
                  toggleStatus.mutate({
                    id: record.id,
                    status: !record.status,
                  })
                }
                disabled={toggleStatus.isPending}
                className={
                  record.status
                    ? "hover:bg-emerald-500/10 flex cursor-pointer items-center justify-between p-2"
                    : "hover:bg-amber-500/10 flex cursor-pointer items-center justify-between p-2"
                }
              >
                <span>
                  {record.status ? "Nonaktifkan" : "Aktifkan"}
                </span>
                {record.status ? (
                  <Trash className="text-emerald-600" />
                ) : (
                  <Trash className="text-amber-600" />
                )}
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
        <Placeholder title="FAQ" />
        <Button onClick={() => openModal("create")}>+ Tambah FAQ</Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <AppInput
          className="sm:max-w-sm"
          placeholder="Cari pertanyaan / jawaban..."
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setPage(1);
          }}
        />
        <AppSelect
          triggerClassName="sm:w-48"
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value);
            setPage(1);
          }}
          options={[
            { label: "Semua status", value: "all" },
            { label: "Aktif", value: "true" },
            { label: "Nonaktif", value: "false" },
          ]}
        />
      </div>

      <AppTable
        className="pt-4"
        data={listDataFaq.data?.data ?? []}
        columns={columns}
        pagination={listDataFaq.data?.pagination}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
        loading={listDataFaq.isLoading}
      />

      <Modal
        open={modal !== null}
        onOpenChange={(open) => !open && closeModal()}
        title={
          modal === "create"
            ? "Buat FAQ"
            : modal === "edit"
              ? "Ubah FAQ"
              : "Hapus FAQ"
        }
      >
        {(modal === "create" || modal === "edit") && (
          <FaqForm
            key={modal === "edit" ? selectedFaq?.id : "create"}
            mode={modal}
            initialData={modal === "edit" ? (selectedFaq as Faq) : undefined}
            isLoading={createFaq.isPending || updateFaq.isPending}
            onCancel={closeModal}
            onSubmit={(values) =>
              modal === "create"
                ? createFaq.mutate(values, { onSuccess: closeModal })
                : updateFaq.mutate(
                    { id: selectedFaq?.id as string, payload: values },
                    { onSuccess: closeModal },
                  )
            }
          />
        )}

        {modal === "delete" && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Yakin mau hapus FAQ <b>{selectedFaq?.question}</b>? Aksi ini nggak
              bisa dibatalin.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={closeModal}>
                Batal
              </Button>
              <Button
                variant="destructive"
                disabled={deleteFaq.isPending}
                onClick={() =>
                  deleteFaq.mutate(selectedFaq?.id as string, {
                    onSuccess: closeModal,
                  })
                }
              >
                {deleteFaq.isPending ? "Menghapus..." : "Hapus"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default FaqIndex;
