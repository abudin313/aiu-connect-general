import { createFileRoute } from "@tanstack/react-router";
import { OrdersList } from "./my-orders";

export const Route = createFileRoute("/my-sales")({
  head: () => ({ meta: [{ title: "My Sales — AIU Connect" }] }),
  component: () => <OrdersList mode="seller" />,
});
