// Code map: Leaflet map display, marker layers, and geographic selection.
import React, { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap, useMapEvents, Circle } from 'react-leaflet'
import L from 'leaflet'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { api, asArray } from './api'
import { MapPin, LocateFixed, Check, Undo2 } from 'lucide-react'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({iconRetinaUrl:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',iconUrl:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',shadowUrl:'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'})
// Keep the map centered when the selected center coordinate changes.
function Recenter({center}) { const map=useMap(); useEffect(()=>{map.setView(center,13,{animate:true}) },[center,map]); return null }
// Adjust the map viewport to include the saved report coordinates and affected areas.
function FitReports({reports}) { const map=useMap(); useEffect(()=>{const pts=[];reports.forEach(r=>{if(r.latitude!=null&&r.longitude!=null)pts.push([Number(r.latitude),Number(r.longitude)]);const c=r.report_area?.coordinates;if(Array.isArray(c))c.forEach(p=>{if(Array.isArray(p)&&p.length>=2)pts.push([Number(p[1]),Number(p[0])])})});if(pts.length>1)map.fitBounds(pts,{padding:[35,35],maxZoom:11});else if(pts.length===1)map.setView(pts[0],10)},[reports,map]);return null }
// Capture map clicks only while the user is choosing a point or drawing an affected area.
function MapClicks({enabled,onClick}) { useMapEvents({click(e){if(enabled)onClick([e.latlng.lat,e.latlng.lng])}}); return null }
// Display incident markers and support location selection for reports and alert preferences.
export default function MapPage(){
 const navigate=useNavigate(),location=useLocation();const [params]=useSearchParams()
 const pickingPoint=params.get('pick')==='1',pickingPoints=params.get('pickPoints')==='1',pickingReportArea=params.get('pickReportArea')==='1'
 const selectionMode=pickingPoint||pickingPoints||pickingReportArea
 const [points,setPoints]=useState([]),[reports,setReports]=useState([]),[center,setCenter]=useState([36.75,3.05]),[error,setError]=useState('')
 useEffect(()=>{api('/reports/').then(data=>setReports(asArray(data, 'Reports endpoint'))).catch(e=>setError(e.message))},[])
 // Prefer the browser's precise location; fall back to the saved profile coordinates.
 useEffect(()=>{
  let active=true
  const saved=()=>api('/auth/settings/').then(profile=>{
   if(active&&profile.preferred_latitude!=null&&profile.preferred_longitude!=null)
    setCenter([Number(profile.preferred_latitude),Number(profile.preferred_longitude)])
  }).catch(()=>{})
  if(navigator.geolocation){
   navigator.geolocation.getCurrentPosition(pos=>{
    if(active)setCenter([pos.coords.latitude,pos.coords.longitude])
   },saved,{enableHighAccuracy:true,timeout:8000,maximumAge:60000})
  } else saved()
  return ()=>{active=false}
 },[])
 function choosePoint(latlng){if(pickingPoint){const [lat,lng]=latlng;navigate(`/profile/settings?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&tab=alert`);return}setPoints(old=>[...old,latlng])}
 function finish(){
  if(pickingReportArea){if(points.length<3)return;const area={name:'Reported fire area',coordinates:points.map(([lat,lng])=>[lng,lat])};navigate('/report/submit',{state:{...location.state,reportArea:area}});return}
  if(!points.length)return
  const added=points.map(([latitude,longitude],i)=>({name:`Alert point ${i+1}`,latitude,longitude,radius_km:Number(location.state?.defaultRadius)||10}))
  navigate('/profile/settings?tab=alert',{state:{newAreas:added}})
 }
 function locate(){if(!navigator.geolocation){setError('Geolocation is not supported.');return}navigator.geolocation.getCurrentPosition(p=>setCenter([p.coords.latitude,p.coords.longitude]),()=>setError('Location permission denied.'))}
 const located=reports.filter(r=>r.latitude!=null&&r.longitude!=null&&Number.isFinite(Number(r.latitude))&&Number.isFinite(Number(r.longitude)))
 const areaReports=reports.filter(r=>r.report_area?.coordinates?.length>=3)
 return <div className="page-wrap map-page"><div className="page-title map-title"><div><div className="eyebrow">GEOGRAPHIC OVERVIEW</div><h1>{pickingReportArea?'Select affected-area points':pickingPoints?'Select multiple alert points':pickingPoint?'Choose an alert point':'Incident map'}</h1><p>{pickingReportArea?'Click at least three points around the affected fire area, then confirm.':pickingPoints?'Click the map once for each place where you want alerts. Each point becomes a separate alert location.':'Select a location on the map or explore published fire reports.'}</p></div><div className="map-actions"><button className="button button-outline" onClick={locate}><LocateFixed size={16}/> Center on me</button>{selectionMode&&<><button className="button button-outline" onClick={()=>setPoints(v=>v.slice(0,-1))} disabled={!points.length}><Undo2 size={16}/> Undo</button>{!pickingPoint&&<button className="button" onClick={finish} disabled={pickingReportArea?points.length<3:!points.length}><Check size={16}/> Confirm ({points.length})</button>}</>}</div></div>{error&&<div className="notice error">{error}</div>}<div className="map-layout"><div className="map-frame"><MapContainer center={center} zoom={13} scrollWheelZoom className="leaflet-map"><TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><Recenter center={center}/><MapClicks enabled={selectionMode} onClick={choosePoint}/>{located.map(r=><Marker key={r.id} position={[Number(r.latitude),Number(r.longitude)]}><Popup><b>{r.title}</b><br/>{(r.status||'reported').replaceAll('_',' ')}<br/><Link to={`/reports/${r.id}`}>View report</Link></Popup></Marker>)}{areaReports.map(r=><Polygon key={`area-${r.id}`} positions={r.report_area.coordinates.map(([lng,lat])=>[lat,lng])}><Popup><b>{r.title}</b><br/><Link to={`/reports/${r.id}`}>View affected area</Link></Popup></Polygon>)}{points.map((p,i)=><React.Fragment key={`${p[0]}-${p[1]}-${i}`}><Marker position={p}><Popup>{pickingReportArea?`Affected-area point ${i+1}`:`Alert location ${i+1}`}</Popup></Marker>{pickingPoints&&<Circle center={p} radius={10000}/>}</React.Fragment>)}{pickingReportArea&&points.length>=3&&<Polygon positions={points}/>}</MapContainer></div><aside className="map-side panel"><div className="eyebrow">{selectionMode?'POINT SELECTION':'MAPPED REPORTS'}</div>{selectionMode?<><h2>{points.length} <span>selected points</span></h2><p className="muted small">{pickingReportArea?'At least three points form the report area boundary.':'Each selected point is saved as a separate alert location.'}</p>{points.map((p,i)=><div className="map-report map-selected-point" key={`${p[0]}-${p[1]}-${i}`}><MapPin size={16}/><span><b>{pickingReportArea?'Boundary':'Alert point'} {i+1}</b><small>{p[0].toFixed(5)}, {p[1].toFixed(5)}</small></span><button type="button" className="text-button" aria-label={`Remove selected point ${i+1}`} onClick={()=>setPoints(old=>old.filter((_,index)=>index!==i))}>Remove</button></div>)}</>:<><h2>{located.length} <span>incidents</span></h2><p className="muted small">Reports with coordinates appear as markers. Saved report areas appear as shaded polygons.</p>{located.slice(0,8).map(r=><Link className="map-report" to={`/reports/${r.id}`} key={r.id}><MapPin size={16}/><span><b>{r.title}</b><small>{r.location_text||`${Number(r.latitude).toFixed(3)}, ${Number(r.longitude).toFixed(3)}`}</small></span></Link>)}{!located.length&&!areaReports.length&&<p className="muted">No geolocated reports yet.</p>}</>}</aside></div></div>
}
