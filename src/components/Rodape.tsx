"use client";

import Link from "next/link";
import { dados, navegacao, site } from "@/content/site";
import { rota } from "@/lib/lingua";
import { useLingua } from "@/lib/useLingua";
import { BotaoWhatsapp } from "./BotaoWhatsapp";
import { BotaoPassagem } from "./Passagem";
import { Lado } from "./Lado";
import { Frase, type ParteFrase } from "./Frase";

/**
 * Largura da frase em "em" (medida na Gotham Condensed Bold em caixa-alta:
 * ≈ 0,47 em por caractere, espaços incluídos, mais as imagens). No desktop a
 * letra é o menor entre o display e o que cabe numa linha (como "Donate
 * [imagem] Today" na referência); no celular a frase quebra normalmente.
 */
function medida(partes: ParteFrase[]) {
  return partes.reduce<number>((m, p) => m + (typeof p === "string" ? (p.length + 1) * 0.47 : (p.largura ?? 1.6) + 0.3), 0).toFixed(2);
}

/** Rodapé: o fundo do lado atual, uma frase de encerramento com imagem, a grade de sempre, o registro profissional e a troca de lado. */
export function Rodape() {
  const { l, t } = useLingua();
  const s = dados(l);
  const encerramentos: [string, ParteFrase[]][] = [
    [
      "visivel",
      l === "en"
        ? ["Until the", { sorteio: "visivel", forma: "retangulo", largura: 1.5 }, "next conversation."]
        : ["Até a", { sorteio: "visivel", forma: "retangulo", largura: 1.5 }, "próxima conversa."],
    ],
    [
      "simbolico",
      l === "en"
        ? ["The dream", { sorteio: "simbolico", forma: "arco", largura: 1.1 }, "goes on."]
        : ["O sonho", { sorteio: "simbolico", forma: "arco", largura: 1.1 }, "continua."],
    ],
  ];
  return (
    <footer className="rodape">
      {/* ENCERRAMENTO EDITORIAL (rodada 9; princípio do rodapé da obama.org,
          "Donate [imagem] Today"): uma frase curta em que a imagem entra entre
          as palavras, na altura das maiúsculas, e um complemento em corpo de
          leitura. Cada lado fecha com a própria voz. */}
      <div className="rodape__topo grade">
        {encerramentos.map(([lado, partes]) => (
          <Frase key={lado} className={`rodape__frase so-${lado}`} partes={partes} style={{ "--medida": medida(partes) } as React.CSSProperties} />
        ))}
        <p className="rodape__complemento">
          <Lado
            v={t(
              "Atendimento online em Psicologia Analítica, em português e em inglês. Para agendar ou tirar dúvidas, escreva.",
              "Online sessions in Analytical Psychology, in Portuguese and in English. To book a session or ask a question, write.",
            )}
            s={t("Se alguma imagem ficou com você, escreva.", "If an image stayed with you, write.")}
          />
        </p>
        <div className="rodape__cta">
          <BotaoWhatsapp claro />
          <Link href={rota(l, "/contato/")} className="ui link-linha">
            {t("Outras formas de contato", "Other ways to get in touch")}
          </Link>
        </div>
      </div>

      <div className="rodape__grade grade">
        <div className="rodape__col rodape__col--id">
          <p className="rodape__nome">{site.nome}</p>
          <p className="ui">
            {s.profissao} · CRP {site.crp}
            <br />
            {t("Psicologia Analítica", "Analytical Psychology")} · {s.atendimento}
            <br />
            {t(`Em português e em inglês · Base em ${site.cidade} – ${site.estado}, Brasil`, `In English and Portuguese · Based in ${site.cidade}, Brazil`)}
          </p>
          <div className="rodape__lado">
            <BotaoPassagem />
          </div>
        </div>
        <nav className="rodape__col" aria-label={t("Rodapé", "Footer")}>
          <p className="rotulo rodape__titulo">{t("Páginas", "Pages")}</p>
          <ul className="ui">
            <li>
              <Link href={rota(l, "/")}>{t("Início", "Home")}</Link>
            </li>
            {navegacao.map((n) => (
              <li key={n.href}>
                <Link href={rota(l, n.href)}>{l === "en" ? n.en.curto : n.curto}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="rodape__col">
          <p className="rotulo rodape__titulo">{t("Redes", "Social")}</p>
          <ul className="ui">
            {Object.values(site.redes).map((r) => (
              <li key={r.rotulo}>
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.rotulo} <span className="rodape__suave">{r.usuario}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="rodape__col">
          <p className="rotulo rodape__titulo">{t("Créditos", "Credits")}</p>
          <p className="ui rodape__suave">
            {t(
              "Composto em Georgia e Gotham Condensed. Obras de acervos abertos (Met, Art Institute of Chicago, British Library, Wellcome Collection).",
              "Set in Georgia and Gotham Condensed. Artworks from open collections (Met, Art Institute of Chicago, British Library, Wellcome Collection).",
            )}
          </p>
          <p className="ui">
            <Link href={rota(l, "/creditos/")} className="link-linha">
              {t("Créditos e licenças das imagens", "Image credits and licences")}
            </Link>
          </p>
        </div>
      </div>

      <div className="rodape__nota grade ui">
        <p>
          {t(
            "Este site tem caráter informativo e não substitui atendimento de urgência. Em crise, procure o serviço de emergência do lugar onde você está; no Brasil, o CVV (188) ou o SAMU (192).",
            "This site is for information only and does not replace emergency care. In a crisis, contact the emergency services where you are; in Brazil, CVV (188) or SAMU (192).",
          )}
        </p>
        <p className="rodape__autoria">
          {t("Site concebido e desenvolvido por ", "Website designed and developed by ")}
          <a href="https://bragahouser.com.br/" target="_blank" rel="noopener" className="link-linha">
            Gabriel Braga
          </a>
        </p>
      </div>
    </footer>
  );
}
