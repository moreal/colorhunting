import { For, omit } from "solid-js";
import { InfoPopup, type InfoPopupProps } from "../components";
import "./ColorHuntingInfoPopup.css";

export type ColorHuntingInfoPopupProps = Omit<InfoPopupProps, "children" | "title"> & {
  title?: string;
};

const PROFILE_LINKS: readonly {
  description: string;
  href: string;
  label: string;
}[] = [
  {
    description: "Design by",
    href: "https://www.behance.net/Oyoung50",
    label: "@OYOUNG",
  },
  {
    description: "Developed by",
    href: "https://github.com/moreal",
    label: "@moreal",
  },
];

export function ColorHuntingInfoPopup(props: ColorHuntingInfoPopupProps) {
  const popupProps = omit(props, "closeLabel", "title");

  return (
    <InfoPopup
      closeLabel={props.closeLabel ?? "컬러헌팅 정보 닫기"}
      title={props.title ?? "컬러헌팅(Color Hunting)"}
      {...popupProps}
    >
      <div class="color-hunting-info-content">
        <p>
          컬러헌팅(Color Hunting)이란
          <br />
          특정한 색상을 정해 일상이나 자연 속에서 보물찾기하듯 찾고, 사진으로 기록하며 주변 환경을
          새롭게 관찰하는 활동입니다.
        </p>
        <p class="color-hunting-info-privacy">
          (p.s. 사진은 외부로 업로드되지 않고 사용 중인 기기 안에서만 처리됩니다! 걱정하지 마세요!)
        </p>
        <ul aria-label="프로필 링크" class="color-hunting-profile-links">
          <For each={PROFILE_LINKS}>
            {(link) => (
              <li>
                {link.description}{" "}
                <a
                  class="color-hunting-profile-link"
                  href={link.href}
                  rel="noreferrer"
                  target="_blank"
                >
                  {link.label}
                </a>
              </li>
            )}
          </For>
        </ul>
      </div>
    </InfoPopup>
  );
}
