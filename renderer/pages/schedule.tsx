import React from 'react'
import Head from 'next/head'
import NavBar from '../components/NavBar'
import { REQUEST_SCHEDULE, REQUEST_OFFICIALS, REQUEST_OPEN_SCHEDULE, REQUEST_SAVE_SCHEDULE, REQUEST_UPDATE_SCHEDULE, RESPONSE_OFFICIALS, RESPONSE_SCHEDULE, RESPONSE_SCHEDULE_SAVE, REQUEST_EXPORT_SCHEDULE, RESPONSE_OFFICIAL_LEVELS, REQUEST_OFFICIAL_LEVELS } from '../../common/events'
import { Official, PlannedMatch, Team } from '../../common/interfaces'
import styled from 'styled-components'

const Attribute = styled.div<{ $overflow?: boolean}>`
  height: 4vh;
  ${props => props.$overflow ? "overflow: hidden" : "overflow: initial"}
`

const Game = styled.div`
  display: grid;
  grid-template-columns: .5fr .3fr .1fr .7fr 1fr 1fr 1fr 1fr;
  background-color: #2f3241;
  color: white;
`

export default function SchedulePage() {
  const [scheduleMap, setScheduleMap] = React.useState<Map<string, PlannedMatch>>();
  const [teams, setTeams] = React.useState<Map<string, Team>>(new Map());
  const [officials, setOfficials] = React.useState<Official[]>([]);
  const [licentieNiveauMap, setLicentieNiveauMap] = React.useState<[string, number][]>([])

  React.useEffect(() => {
    window.ipc.on(RESPONSE_SCHEDULE, (schedule: PlannedMatch[]) => {
      const map = new Map<string, PlannedMatch>();
      schedule.forEach((match) => { map.set(match.wedstrijd.code, match) })
      console.log("Wedstrijden van de backend!")
      setScheduleMap(map)
    })
    window.ipc.on(RESPONSE_SCHEDULE_SAVE, (message: string) => {
      alert(message)
    })
    window.ipc.on(RESPONSE_OFFICIALS, (teams: Team[]) => {
      const result = teams
        .sort((a, b) => a.naam.localeCompare(b.naam))
        .reduce((map, obj) => (map[obj.naam] = obj, map), new Map<string, Team>());
      setTeams(result)
      setOfficials(teams.flatMap((team) => team.officials))
    })
    window.ipc.on(RESPONSE_OFFICIAL_LEVELS, (licentieNiveauMap: [string, number][]) => {
      setLicentieNiveauMap(licentieNiveauMap)
    })
    window.ipc.send(REQUEST_OFFICIAL_LEVELS, undefined)
    window.ipc.send(REQUEST_OFFICIALS, undefined)
    window.ipc.send(REQUEST_SCHEDULE, undefined)
  }, [])

  const renderTellerSelectionMenu = (callback: (naam: string) => void, currentTeam: string | undefined) => {
    return (
      <select
        value={currentTeam || "Geen"}
        onChange={(event) => { callback(event.target.value) }}
      >
        {
          Object.values(teams).map((team: Team) => {
            return <option value={team.naam}>{team.naam}</option>
          })
        }
      </select>
    )
  }

  const renderOfficialSelectionMenu = (callback: (naam: string) => void, current: Official | undefined, thuisTeam: Team) => {
    return (
      <select
        value={(current && current.naam) || "Geen"}
        onChange={(event) => { callback(event.target.value) }}
      >
        {
          Object.values(teams)
          .filter((team: Team) => thuisTeam && team.naam != thuisTeam.naam)
          .map((team: Team) => {
            return (
              <optgroup label={team.naam}>
                {
                  team.officials
                  .filter((official) => {
                      const licentieNiveau = licentieNiveauMap.find(licentieEntry => licentieEntry[0] === thuisTeam.niveau)
                      if (licentieNiveau) {
                        return official.licentieNiveau >= licentieNiveau[1]
                      } else {
                        return true
                      }
                  })
                  .map((official) => {
                    return (
                      <option value={official.naam}>{official.naam}</option>
                    )
                  })
                }
              </optgroup>
            )
          })
        }
      </select>
    )
  }

  const convertMapToComponents = () => {

    const handleTellerChange = (gameCode, value) => {
      const newEntry = scheduleMap.get(gameCode)
      newEntry.teller = value;
      setScheduleMap((map) => new Map(map.set(gameCode, newEntry)))
      window.ipc.send(REQUEST_UPDATE_SCHEDULE, Array.from(scheduleMap.values()))
    }

    const handleScheidsrechterChange = (gameCode, value) => {
      console.log("Updating scheidsrechter: " + JSON.stringify(value))
      const newEntry = scheduleMap.get(gameCode)
      newEntry.scheidsrechter = officials.find((official) => official.naam === value)
      setScheduleMap((map) => new Map(map.set(gameCode, newEntry)))
      window.ipc.send(REQUEST_UPDATE_SCHEDULE, Array.from(scheduleMap.values()))
    }

    return Array.from(scheduleMap.entries()).map(([code, game]) => {
      const associatedTeam: Team = Object.values(teams).find((team) => team.naam === game.wedstrijd.thuisTeam)
      if (!associatedTeam) {
        console.log("Could not find team: " + game.wedstrijd.thuisTeam)
      }
      return (
        <Game>
          <Attribute>{game.wedstrijd.datum}</Attribute>
          <Attribute>{game.wedstrijd.tijd}</Attribute>
          <Attribute>{game.wedstrijd.veld}</Attribute>
          <Attribute $overflow>{game.wedstrijd.thuisTeam.replace("Volleybaldingen.nl / Servia HS 1", "Servia HS 1")}</Attribute>
          <Attribute $overflow>{game.wedstrijd.uitTeam}</Attribute>
          <Attribute>{Object.values(teams).find((team) => team.naam === game.wedstrijd.thuisTeam)?.coach ?? "Geen"}</Attribute>
          <Attribute>{ /** Scheidsrechter */ renderOfficialSelectionMenu((official) => handleScheidsrechterChange(code, official), game.scheidsrechter, associatedTeam)}</Attribute>
          <Attribute>{ /** Teller */ renderTellerSelectionMenu((team) => handleTellerChange(code, team), game.teller)}</Attribute>
        </Game>
      )
    })
  }

  const renderSchedule = () => {
    return (
      <>
        {
          convertMapToComponents()
        }
      </>
    )
  }

  return (
    <React.Fragment>
      <Head>
        <title>Next - Nextron (basic-lang-typescript)</title>
      </Head>
      <NavBar />
      <div>
        <button
          onClick={() => {
            window.ipc.send(REQUEST_OPEN_SCHEDULE, undefined)
          }}
        >
          Select schedule file
        </button>
      </div>
      <div>
        {scheduleMap && renderSchedule()}
      </div>
      <div>
        <button
          onClick={() => {
            window.ipc.send(REQUEST_UPDATE_SCHEDULE, Array.from(scheduleMap.values()))
          }}
        >
          Update schedule
        </button>
      </div>
      <div>
        <button
          onClick={() => {
            window.ipc.send(REQUEST_SAVE_SCHEDULE, undefined)
          }}
        >
          Save schedule
        </button>
      </div>
      <div>
        <button
          onClick={() => {
            window.ipc.send(REQUEST_EXPORT_SCHEDULE, undefined)
          }}
        >
          Export schedule
        </button>
      </div>
    </React.Fragment>
  )
}
