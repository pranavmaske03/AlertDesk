const STYLES = {
  open: "bg-blue-100 text-blue-700",
  investigating: "bg-purple-100 text-purple-700",
  resolved: "bg-green-100 text-green-700",
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] || "bg-gray-100 text-gray-700";
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}
    >
      {status}
    </span>
  );
}