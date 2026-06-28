import React from "react";

interface TeamFlagProps {
  teamName: string;
  teamCode?: string;
  className?: string;
}

// Nome em português → código ISO 3166-1 alpha-2 (flagcdn)
const NAME_TO_ISO: Record<string, string> = {
  "México": "mx", "República Tcheca": "cz", "Coreia do Sul": "kr", "África do Sul": "za",
  "Canadá": "ca", "Bósnia-Herzegovina": "ba", "Bósnia e Herzegovina": "ba", "Suíça": "ch", "Catar": "qa",
  "Brasil": "br", "Escócia": "gb-sct", "Haiti": "ht", "Marrocos": "ma",
  "Paraguai": "py", "Turquia": "tr", "Austrália": "au", "Estados Unidos": "us",
  "Equador": "ec", "Alemanha": "de", "Costa do Marfim": "ci", "Curaçao": "cw",
  "Holanda": "nl", "Suécia": "se", "Japão": "jp", "Tunísia": "tn",
  "Bélgica": "be", "Irã": "ir", "Egito": "eg", "Nova Zelândia": "nz",
  "Espanha": "es", "Uruguai": "uy", "Arábia Saudita": "sa", "Cabo Verde": "cv",
  "Noruega": "no", "França": "fr", "Senegal": "sn", "Iraque": "iq",
  "Argentina": "ar", "Áustria": "at", "Argélia": "dz", "Jordânia": "jo",
  "Colômbia": "co", "Portugal": "pt", "Uzbequistão": "uz", "RD Congo": "cd",
  "Inglaterra": "gb-eng", "Croácia": "hr", "Panamá": "pa", "Gana": "gh",
  // extras
  "Itália": "it", "Camarões": "cm", "Polônia": "pl", "Honduras": "hn",
  "Nigéria": "ng", "Jamaica": "jm", "Chile": "cl", "Peru": "pe",
  "Costa Rica": "cr", "Dinamarca": "dk", "Ucrânia": "ua", "Turquemenistão": "tm",
  "Gales": "gb-wls", "Eslováquia": "sk", "Sérvia": "rs", "Geórgia": "ge",
};

// ESPN 3-letter abbreviation → ISO code (para quando teamCode vem do DB)
const ABBR_TO_ISO: Record<string, string> = {
  mex:"mx", cze:"cz", kor:"kr", rsa:"za", can:"ca", bih:"ba", sui:"ch", qat:"qa",
  bra:"br", sco:"gb-sct", hai:"ht", mar:"ma", par:"py", tur:"tr", aus:"au", usa:"us",
  ecu:"ec", ger:"de", civ:"ci", cuw:"cw", ned:"nl", swe:"se", jpn:"jp", tun:"tn",
  bel:"be", irn:"ir", egy:"eg", nzl:"nz", esp:"es", uru:"uy", ksa:"sa", cpv:"cv",
  nor:"no", fra:"fr", sen:"sn", irq:"iq", arg:"ar", aut:"at", alg:"dz", jor:"jo",
  col:"co", por:"pt", uzb:"uz", cod:"cd", eng:"gb-eng", cro:"hr", pan:"pa", gha:"gh",
};

function resolveIso(teamName: string, teamCode?: string): string {
  // 1. teamCode já está correto (2 letras ou gb-xxx)
  if (teamCode && teamCode.length <= 6 && !ABBR_TO_ISO[teamCode.toLowerCase()]) {
    return teamCode.toLowerCase();
  }
  // 2. teamCode é abreviação ESPN de 3 letras
  if (teamCode && ABBR_TO_ISO[teamCode.toLowerCase()]) {
    return ABBR_TO_ISO[teamCode.toLowerCase()];
  }
  // 3. Resolver pelo nome
  const key = Object.keys(NAME_TO_ISO).find(
    k => k.toLowerCase() === teamName.trim().toLowerCase()
  );
  return key ? NAME_TO_ISO[key] : "";
}

export default function TeamFlag({
  teamName,
  teamCode,
  className = "w-5 h-3.5 object-cover rounded-sm shadow-sm opacity-90 inline-block",
}: TeamFlagProps) {
  if (
    !teamName ||
    teamName.startsWith("Pendente") ||
    teamName.startsWith("Vencedor") ||
    teamName.startsWith("Perdedor") ||
    teamName.toLowerCase().includes("selecione")
  ) {
    return <span className="text-sm shrink-0 select-none">🏆</span>;
  }

  const iso = resolveIso(teamName, teamCode);

  if (!iso) {
    return <span className="text-sm shrink-0 select-none" title={teamName}>🏳️</span>;
  }

  const primary = `https://flagcdn.com/w40/${iso}.png`;
  const fallback1 = `https://flagpedia.net/data/flags/w320/${iso}.png`;
  const fallback2 = `https://hatscripts.github.io/circle-flags/flags/${iso}.svg`;

  return (
    <img
      src={primary}
      alt={teamName}
      title={teamName}
      referrerPolicy="no-referrer"
      className={`${className} inline`}
      onError={(e) => {
        const img = e.currentTarget;
        if (img.src === primary) { img.src = fallback1; return; }
        if (img.src === fallback1) { img.src = fallback2; return; }
        img.style.display = "none";
      }}
    />
  );
}
