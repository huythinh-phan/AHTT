import type { Metadata } from "next";
import Image from "next/image";

import { HandicapTable, MatchLengths } from "@/components/public/Rules";
import { DEFAULT_CONFIG } from "@/domain/config-schema";

export const metadata: Metadata = {
  title: "Luật thi đấu – Bóng bàn AH",
  description: "Luật, mức chấp điểm giữa các hạng và sơ đồ địa điểm AH2.",
};

const headingClass = "mb-3 font-score text-3xl font-bold text-table";

/** Content comes from the organisers' rules of AH14 and docs/03 – never invented here. */
export default function RulesPage() {
  return (
    <div className="flex flex-col gap-12">
      <div>
        <h1 className="font-score text-5xl font-bold text-table">Luật thi đấu</h1>
        <p className="mt-2 max-w-prose">
          Đây là luật chung của các giải AH. Giải nào đổi số set hay mức chấp thì ghi ở trang thông
          tin của giải đó.
        </p>
      </div>

      <section>
        <h2 className={headingClass}>Chấp điểm</h2>
        <div className="mb-4 max-w-prose space-y-2">
          <p>
            VĐV chia ba hạng, A cao nhất rồi đến B và C. Khi gặp người hạng thấp hơn, người hạng cao
            bắt đầu set từ 0 và cho đối thủ điểm sẵn. Cùng hạng thì không chấp.
          </p>
          <p>
            Người chấp giao bóng trước: giao 1 quả nếu số điểm chấp của set là số lẻ, 2 quả nếu là
            số chẵn. Sau đó mỗi người giao 2 quả một lượt.
          </p>
        </div>
        <HandicapTable rules={DEFAULT_CONFIG} />
        <p className="mt-3">Trận 3 set dùng mức của ba set đầu.</p>
      </section>

      <section>
        <h2 className={headingClass}>Một trận</h2>
        <p className="mb-4 max-w-prose">
          Mỗi set đánh đến {DEFAULT_CONFIG.setPoints} điểm. Nếu hòa 10–10 thì phải hơn đối thủ{" "}
          {DEFAULT_CONFIG.deuceMargin} điểm. Tỷ số trên trang đã gồm điểm chấp.
        </p>
        <MatchLengths rules={DEFAULT_CONFIG} />
      </section>

      <section className="max-w-prose space-y-2">
        <h2 className={headingClass}>Vòng bảng và vòng loại trực tiếp</h2>
        <p>
          Mỗi bảng đánh vòng tròn, thắng được 1 điểm, thua 0 điểm. Hai người nhiều điểm nhất mỗi
          bảng đi tiếp.
        </p>
        <p>
          Bằng điểm thì xét hiệu số set thắng trừ set thua. Vẫn bằng ở vị trí đi tiếp thì đánh thêm
          1 set với nhau, rồi mới bốc thăm.
        </p>
        <p>
          Hai người thua bán kết đồng hạng 3. Nếu không đồng ý chia hạng thì đánh thêm trận tranh
          hạng 3.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>Cần nhớ khi ra sân</h2>
        <ul className="max-w-prose list-disc space-y-1 pl-5">
          <li>Không mặc áo trắng toàn thân.</li>
          <li>Mỗi trận được xin dừng một lần, 60 giây.</li>
          <li>Bóng thi đấu là Yinhe 40+, ban tổ chức chuẩn bị.</li>
          <li>Có giải cho hạng Nhất, Nhì và Ba.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>Địa điểm AH2</h2>
        <Image
          src="/so-do-ah2.webp"
          width={1100}
          height={825}
          sizes="(min-width: 768px) 672px, 100vw"
          alt="Sơ đồ khu AH2. Đi từ lối vào AH2: khu thi đấu ở phía trên bên trái với bàn 4 và 1 ở hàng trên, bàn 3 và 2 ở hàng dưới. Không gian văn hóa, nơi khai mạc, nằm ngay dưới khu thi đấu. Bãi đỗ xe ở phía dưới bên phải."
          className="w-full max-w-2xl border-2 border-table"
        />
      </section>
    </div>
  );
}
