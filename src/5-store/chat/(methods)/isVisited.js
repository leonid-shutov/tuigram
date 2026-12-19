/** @type {ChatStoreSelf['isVisited']} */
(place) => self.visits.some((visit) => Place.equals(visit.place, place));
