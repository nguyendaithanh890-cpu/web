import {it,expect} from 'vitest'
import {csv,raw,defaults,exportCsv,parseFile} from './files'
import {serialize,deserialize,fresh} from './session'
import {crc,sr} from './sr'
const sample='time_s,TX,RX\n0,0,1\n0.001,1,0'
it('valid CSV, mapping, time unit and raw round trips',async()=>{
 const r=csv(sample,'csv',defaults)
 expect([...r.data]).toEqual([2,1]);expect(r.rate).toBe(1000)
 expect([...csv(await exportCsv(r).text(),'csv',defaults).data]).toEqual([2,1])
 expect(csv('0;1\n1;1','x',{...defaults,delimiter:';'}).data[0]).toBe(2)
 expect(csv(sample,'x',{...defaults,unit:.001,order:'3,2'}).data[0]).toBe(1)
 const b=raw(Uint8Array.of(128,255),'test', {...defaults,reverse:true})
 expect([...b.data]).toEqual([1,255])
 expect((await parseFile(new File([b.data.slice()],'test.bin'),defaults)).record.data).toEqual(b.data)
})
it.each(['','a,b','1,2','0,1\n0','1,\n','time,TX\n0,1\n0,0','time,TX\n1,0\n0,1',sample+'\n0.005,0,0'])('rejects invalid CSV %s',text=>expect(()=>csv(text,'test',defaults)).toThrow())
it('event conversion is opt in',()=>expect(csv(sample+'\n0.005,0,0','x',{...defaults,events:true,rate:1000}).data.length).toBe(6))
it.each([true,false])('session round trip, corrupt data and version %s',async json=>{
 const session=fresh(csv(sample,'a',defaults))
 const b=await serialize(session,json).arrayBuffer()
 const parsed=deserialize(b,json)
 expect(parsed.record.data).toEqual(session.record.data)
 expect(parsed.settings).toEqual(session.settings)
 new Uint8Array(b)[b.byteLength-1]^=1
 expect(()=>deserialize(b,json)).toThrow()
 expect(()=>deserialize(new TextEncoder().encode('{"version":2}').buffer,true)).toThrow()
})
it('ZIP guard and CRC32 test vector',async()=>{
 expect(crc(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
 await expect(sr(new ArrayBuffer(300),'bad',128)).rejects.toThrow()
})
