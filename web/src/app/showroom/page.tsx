import { redirect } from "next/navigation";

/** Legacy showroom URL — homepage is the footwear + apparel experience. */
export default function ShowroomPage() {
  redirect("/");
}
