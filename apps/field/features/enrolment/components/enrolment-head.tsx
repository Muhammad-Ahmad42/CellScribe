import { Logo } from "@/components/logo";
import { PageHeader } from "@/components/page-header";

type EnrolmentHeadProps = {
  title: string;
  line?: string;
  logo?: boolean;
  back?: { label: string; onPress: () => void };
};

export function EnrolmentHead({
  title,
  line,
  logo = true,
  back,
}: EnrolmentHeadProps) {
  return (
    <PageHeader
      title={title}
      line={line}
      back={back}
      leading={logo ? <Logo /> : undefined}
    />
  );
}
// K1's head: the logo, the title and its line, the phone's form of A1's card head.
