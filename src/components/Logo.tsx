import type { JSX } from "@solidjs/web";
import { Match, omit, Switch } from "solid-js";
import logoUrl from "../logo.svg";

type LinkLogoProps = Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "inert"> & {
  as?: "link";
  inert?: false;
};

type ButtonLogoProps = Omit<
  JSX.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "inert" | "type"
> & {
  as: "button";
  inert?: false;
};

type InertLogoProps = Omit<JSX.HTMLAttributes<HTMLSpanElement>, "children" | "inert"> & {
  inert: true;
};

export type LogoProps = ButtonLogoProps | InertLogoProps | LinkLogoProps;

export function Logo(props: LogoProps) {
  return (
    <Switch fallback={<LinkLogo {...(props as LinkLogoProps)} />}>
      <Match when={isInertLogoProps(props)}>
        <InertLogo {...(props as InertLogoProps)} />
      </Match>
      <Match when={isButtonLogoProps(props)}>
        <ButtonLogo {...(props as ButtonLogoProps)} />
      </Match>
    </Switch>
  );
}

function InertLogo(props: InertLogoProps) {
  const spanProps = omit(props, "aria-label", "class", "inert");

  return (
    <span {...spanProps} aria-hidden="true" class={["ds-logo", props.class]}>
      <LogoContent />
    </span>
  );
}

function ButtonLogo(props: ButtonLogoProps) {
  const buttonProps = omit(props, "aria-label", "as", "class", "inert");

  return (
    <button
      aria-label={props["aria-label"] ?? "Colorhunting"}
      class={["ds-logo", props.class]}
      type="button"
      {...buttonProps}
    >
      <LogoContent />
    </button>
  );
}

function LinkLogo(props: LinkLogoProps) {
  const linkProps = omit(props, "aria-label", "as", "class", "href", "inert");

  return (
    <a
      aria-label={props["aria-label"] ?? "Colorhunting home"}
      class={["ds-logo", props.class]}
      href={props.href ?? "/"}
      {...linkProps}
    >
      <LogoContent />
    </a>
  );
}

function LogoContent() {
  return (
    <>
      <img alt="" aria-hidden="true" class="ds-logo-image" src={logoUrl} />
      <span class="ds-visually-hidden">Colorhunting</span>
    </>
  );
}

function isButtonLogoProps(props: LogoProps): props is ButtonLogoProps {
  return "as" in props && props.as === "button";
}

function isInertLogoProps(props: LogoProps): props is InertLogoProps {
  return props.inert === true;
}
