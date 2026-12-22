"use client";

import { useEffect, useRef, useState } from "react";
import { site, whatsappUrl } from "@/content/site";
import { Icone } from "./Icone";
import { Lado } from "./Lado";
import { Obra } from "./Obra";
import { useLingua } from "@/lib/useLingua";

/**
 * Cartão-postal que vira ao clicar (ou com Enter/Espaço).
 * Frente: íris de Hokusai. Verso: a mensagem e os caminhos de contato, com
 * links de verdade (WhatsApp, Instagram, TikTok e LinkedIn). Clicar no verso
 * fora dos links desvira; o botão abaixo do cartão faz o mesmo no teclado.
 * A face escondida fica inerte: nem foco, nem leitor de tela.
 */
export function Postal() {
  const { l, t } = useLingua();
  const [virado, setVirado] = useState(false);
  const mexeu = useRef(false);
  const frente = useRef<HTMLButtonElement>(null);
  const volta = useRef<HTMLButtonElement>(null);
  const virar = (v: boolean) => {
    mexeu.current = true;
    setVirado(v);
  };
  // o foco acompanha a face à vista (a outra ficou inerte)
  useEffect(() => {
    if (mexeu.current) (virado ? volta : frente).current?.focus({ preventScroll: true });
  }, [virado]);

  const zap = whatsappUrl(l);
  const caminhos = [...(zap ? [{ rotulo: "WhatsApp", url: zap }] : []), ...Object.values(site.redes).map(({ rotulo, url }) => ({ rotulo, url }))];

  return (
    <div className="postal-wrap revelar" style={{ "--atraso": "0.2s" } as React.CSSProperties}>
      <div className={`postal ${virado ? "postal--virado" : ""}`}>
        <button
          type="button"
          ref={frente}
          className="postal__face postal__frente"
          onClick={() => virar(true)}
          inert={virado}
          aria-label={t("Virar o cartão-postal e ver os contatos", "Turn the postcard over and see the contacts")}
        >
          <Obra chave="hokusai-iris" alt="" />
          <span className="postal__saudacao">
            {t("Lembranças", "Greetings")}
            <br />
            {t("de", "from")} {site.cidade}
          </span>
        </button>
        <div
          className="postal__face postal__verso"
          inert={!virado}
          onClick={(e) => {
            if (!(e.target as Element).closest("a")) virar(false);
          }}
        >
          <div className="postal__mensagem">
            <p>
              {t("Oi, Malu!", "Hi, Malu!")}
              <br />
              <Lado
                v={t("Gostaria de saber mais sobre o atendimento…", "I would like to know more about the sessions…")}
                s={t("Tenho uma história para contar…", "I have a story to tell…")}
              />
            </p>
            <p className="postal__remetente ui">
              {site.nomeConselho}
              <br />
              CRP {site.crp}
            </p>
          </div>
          <div className="postal__endereco">
            <span className="postal__carimbo rotulo" aria-hidden="true">
              {site.cidade}
              <br />
              SP
            </span>
            <span className="postal__selo">
              <Obra chave="redon-sita" pequena alt="" />
            </span>
            <ul className="postal__caminhos" aria-label={t("Caminhos de contato", "Ways to get in touch")}>
              {caminhos.map((c) => (
                <li key={c.rotulo}>
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className="postal__caminho">
                    {c.rotulo}
                    <Icone nome="seta-diagonal" />
                    <span className="sr-only">{t(" (abre em uma nova aba)", " (opens in a new tab)")}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <p className="ui postal__dica">
        {virado ? (
          <button type="button" ref={volta} className="link-linha" onClick={() => virar(false)}>
            {t("Virar de volta", "Turn it back")}
          </button>
        ) : (
          t("Clique no cartão para virar.", "Click the card to turn it over.")
        )}
      </p>
    </div>
  );
}
