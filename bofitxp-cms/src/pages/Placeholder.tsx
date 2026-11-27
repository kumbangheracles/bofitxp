import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Placeholder({ title }: { title: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Build this page with useQuery + the shared axios instance.</CardDescription>
      </CardHeader>
    </Card>
  );
}
