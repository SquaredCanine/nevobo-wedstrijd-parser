export function licentieNiveauToString(niveau: number, licentieNiveauMap: [string, number][]): string {
    const licentie = licentieNiveauMap.find(niveauEntry => niveauEntry[1] == niveau)
    if (licentie) {
        return licentie[0]
    } else {
        return "UNKNOWN"
    }
}
