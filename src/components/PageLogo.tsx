import { Logo, type LogoProps } from "./Logo";

export type PageLogoProps = LogoProps;

export function PageLogo(props: PageLogoProps) {
  return <Logo {...props} class={["ds-page-logo", props.class]} />;
}
