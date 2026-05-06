export class AppError extends Error {
    statusCode: number

    constructor(message: string, statusCode: number) {
        super(message)
        this.statusCode = statusCode
        this.name = 'AppError'
    }
}

export class NotFoundError extends AppError{
    constructor(message = 'Record not found.') {
        super(message, 404)
        this.name = 'NotFoundError'
    }
}

export class ForbiddenError extends AppError{
    constructor(message = 'Forbidden') {
        super(message, 403)
        this.name = 'ForbiddenError'
    }
}

export class ValidationError extends AppError {
    constructor(message = 'Validation failed') {
        super(message, 400)
        this.name = 'ValidationError'
    }
}

export class ConflictError extends AppError {
    constructor(message = 'Resource already exists') {
        super(message, 409)
        this.name = 'ConflictError'
    }
}

