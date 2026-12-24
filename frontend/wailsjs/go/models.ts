export namespace main {
	
	export class ImportResult {
	    added: number;
	    skipped: number;
	    failed: number;
	
	    static createFrom(source: any = {}) {
	        return new ImportResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.added = source["added"];
	        this.skipped = source["skipped"];
	        this.failed = source["failed"];
	    }
	}
	export class Song {
	    id: number;
	    title: string;
	    artist: string;
	    album: string;
	    liked: boolean;
	    video: boolean;
	
	    static createFrom(source: any = {}) {
	        return new Song(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.title = source["title"];
	        this.artist = source["artist"];
	        this.album = source["album"];
	        this.liked = source["liked"];
	        this.video = source["video"];
	    }
	}

}

